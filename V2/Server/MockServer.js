const http = require('http');
const WebSocket = require('ws');
const GameWorld = require('./GameWorld');
const PlayerManager = require('./PlayerManager');
const PlayerConnections = require('./PlayerConnections');
const EventFactory = require('./events/EventFactory');
const DeltaProtocolBuilder = require('./network/DeltaProtocolBuilder');

const MOCK_PORT = 8089; // Different port for MockServer

class MockServer {
    constructor() {
        this.world = new GameWorld({
            gridSize: 32,
            gridNumX: 512,
            gridNumY: 512,
            updateInterval: 2000
        });
        
        this.playerManager = new PlayerManager();
        this.playerConnections = new PlayerConnections();
        this.eventFactory = new EventFactory();
        this.deltaProtocolBuilder = new DeltaProtocolBuilder();
        
        this.server = null;
        this.wss = null;
    }
    
    start() {
        // Create HTTP server
        this.server = http.createServer();
        
        // Create WebSocket server
        this.wss = new WebSocket.Server({ server: this.server });
        
        // Setup WebSocket handlers
        this.wss.on('connection', (ws, req) => {
            const playerId = `mock_player_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            
            // Register player connection
            this.playerConnections.createConnection(playerId, {
                socket: ws,
                ip: req.socket.remoteAddress,
                port: req.socket.remotePort
            });
            
            // Initialize player state (don't set viewGridPort initially - let client send it)
            this.playerManager.upsertPlayer(playerId, {
                cameraLocation: { x: 0, y: 0 },
                viewGridPort: {
                    left: 0,
                    top: 0,
                    width: 0,
                    height: 0
                },
                character: null
            });
            
            console.log(`[MockServer] Player ${playerId} connected from ${req.socket.remoteAddress}:${req.socket.remotePort}`);
            
            // Send hello message
            ws.send(JSON.stringify({
                type: 'hello',
                playerId: playerId,
                gridSize: this.world.gridSize,
                gridNumX: this.world.gridNumX,
                gridNumY: this.world.gridNumY
            }));
            
            // Send snapshot as inserts
            const snapshot = this.world.getSnapshot();
            if (snapshot && snapshot.length > 0) {
                ws.send(JSON.stringify({
                    type: 'delta',
                    payload: snapshot
                }));
                
                // Initialize visible entity set with all entities from snapshot
                const initialEntityIds = new Set(snapshot.map(delta => delta.id).filter(id => id !== undefined));
                this.playerManager.setVisibleEntityIds(playerId, initialEntityIds);
                this.playerManager.markEntitiesInsertSent(playerId, initialEntityIds);
            }
            
            // Handle player status updates
            ws.on('message', (msg) => {
                try {
                    const data = JSON.parse(msg);
                    
                    if (data.type === 'playerStatus') {
                        const player = this.playerManager.getPlayer(playerId);
                        if (player && data.status && data.status.viewGridPort) {
                            const vgp = data.status.viewGridPort;
                            // updateViewGridPort expects 4 separate parameters, not an object
                            this.playerManager.updateViewGridPort(
                                playerId,
                                vgp.left,
                                vgp.top,
                                vgp.width,
                                vgp.height
                            );
                        }
                    } else if (data.type === 'command') {
                        // Handle command messages (from EventHandler.sendCommand)
                        const command = data.command;
                        const payload = data.payload || {};
                        if (command === 'spawn') {
                            const count = Math.max(1, Math.min(2000, Number(payload.count) || 0));
                            const centerGX = typeof payload.centerGX === 'number' ? payload.centerGX : undefined;
                            const centerGY = typeof payload.centerGY === 'number' ? payload.centerGY : undefined;
                            const radiusX = typeof payload.radiusX === 'number' ? payload.radiusX : undefined;
                            const radiusY = typeof payload.radiusY === 'number' ? payload.radiusY : undefined;
                            this.world.spawn(count, centerGX, centerGY, radiusX, radiusY);
                        } else if (command === 'start') {
                            this.world.start();
                        } else if (command === 'stop') {
                            this.world.stop();
                        } else if (command === 'clear') {
                            this.world.clear();
                        }
                    } else if (data.type === 'spawn') {
                        // Handle direct spawn messages (legacy support)
                        const count = Math.max(1, Math.min(2000, Number(data.count) || 0));
                        const centerGX = typeof data.centerGX === 'number' ? data.centerGX : undefined;
                        const centerGY = typeof data.centerGY === 'number' ? data.centerGY : undefined;
                        const radiusX = typeof data.radiusX === 'number' ? data.radiusX : undefined;
                        const radiusY = typeof data.radiusY === 'number' ? data.radiusY : undefined;
                        this.world.spawn(count, centerGX, centerGY, radiusX, radiusY);
                    } else if (data.type === 'start') {
                        this.world.start();
                    } else if (data.type === 'stop') {
                        this.world.stop();
                    } else if (data.type === 'clear') {
                        this.world.clear();
                    }
                } catch (error) {
                    // Ignore parse errors
                }
            });
            
            ws.on('error', (error) => {
                console.error(`[MockServer] WebSocket error for player ${playerId}:`, error);
            });
            
            ws.on('close', () => {
                console.log(`[MockServer] Player ${playerId} disconnected`);
                this.playerConnections.deleteConnection(playerId);
                this.playerManager.removePlayer(playerId);
            });
        });
        
        // Throttle for regular updates: 10 QPS (100ms interval)
        let lastRegularUpdateTime = 0;
        const REGULAR_UPDATE_INTERVAL = 100; // 100ms = 10 QPS
        let pendingUpdates = [];
        
        // Handle world updates
        this.world.on('charactersHavingDeltas', (charactersHavingDeltas, immediate = false) => {
            if (!charactersHavingDeltas || charactersHavingDeltas.length === 0) return;
            
            const now = Date.now();
            
            // If immediate, send right away (shouldn't happen for GameWorld, but keep for consistency)
            if (immediate) {
                _sendCharacterUpdates(charactersHavingDeltas);
                return;
            }
            
            // Otherwise, throttle to 10 QPS
            if (now - lastRegularUpdateTime >= REGULAR_UPDATE_INTERVAL) {
                lastRegularUpdateTime = now;
                _sendCharacterUpdates(charactersHavingDeltas);
                // Process any pending updates
                if (pendingUpdates.length > 0) {
                    const pending = pendingUpdates;
                    pendingUpdates = [];
                    _sendCharacterUpdates(pending);
                }
            } else {
                // Queue for next update cycle (merge updates by character ID to avoid duplicates)
                for (const update of charactersHavingDeltas) {
                    const existingIndex = pendingUpdates.findIndex(p => p.character.id === update.character.id);
                    if (existingIndex >= 0) {
                        // Merge updatedFields
                        const existing = pendingUpdates[existingIndex];
                        const mergedFields = [...new Set([...existing.updatedFields, ...update.updatedFields])];
                        pendingUpdates[existingIndex] = {
                            character: update.character, // Use latest character state
                            updatedFields: mergedFields
                        };
                    } else {
                        pendingUpdates.push(update);
                    }
                }
            }
        });
        
        const _sendCharacterUpdates = (charactersHavingDeltas) => {
            const playerIds = this.playerConnections.getAllPlayerIds();
            if (playerIds.length === 0) return;
            
            const updateEvents = this.eventFactory.createUpdateEventsFromCharacters(charactersHavingDeltas);
            
            for (const { character, updatedFields } of charactersHavingDeltas) {
                if (!character || !character.id || !updatedFields || updatedFields.length === 0) {
                    continue;
                }
                
                for (const playerId of playerIds) {
                    const player = this.playerManager.getPlayer(playerId);
                    if (!player) continue;
                    
                    if (!player.viewGridPort || !player.viewGridPort.width || !player.viewGridPort.height) {
                        // Send updates even without viewport
                        const characterUpdateEvents = updateEvents.filter(event => event.objectId === character.id);
                        const deltas = this.deltaProtocolBuilder.buildDeltasFromEvents(characterUpdateEvents);
                        const validDeltas = deltas.filter(d => d != null);
                        
                        if (validDeltas.length > 0) {
                            const connection = this.playerConnections.getConnection(playerId);
                            if (connection && connection.socket && connection.socket.readyState === WebSocket.OPEN) {
                                try {
                                    connection.socket.send(JSON.stringify({
                                        type: 'delta',
                                        payload: validDeltas
                                    }));
                                } catch (error) {
                                    console.error(`[MockServer] Error sending delta to player ${playerId}:`, error);
                                }
                            }
                        }
                        continue;
                    }
                    
                    // Check if character is in player's viewport area
                    const entitiesInJudgingArea = this.world.getEntitiesInJudgingArea(player.viewGridPort);
                    if (!entitiesInJudgingArea.has(character.id)) {
                        continue;
                    }
                    
                    const characterUpdateEvents = updateEvents.filter(event => event.objectId === character.id);
                    const deltas = this.deltaProtocolBuilder.buildDeltasFromEvents(characterUpdateEvents);
                    const validDeltas = deltas.filter(d => d != null);
                    
                    if (validDeltas.length > 0) {
                        const connection = this.playerConnections.getConnection(playerId);
                        if (connection && connection.socket && connection.socket.readyState === WebSocket.OPEN) {
                            try {
                                connection.socket.send(JSON.stringify({
                                    type: 'delta',
                                    payload: validDeltas
                                }));
                            } catch (error) {
                                console.error(`[MockServer] Error sending delta to player ${playerId}:`, error);
                            }
                        }
                    }
                }
            }
        };
        
        // Handle inserts and removes
        this.world.on('delta', (deltas) => {
            if (!deltas || deltas.length === 0) return;
            
            const insertsAndRemoves = deltas.filter(delta => 
                delta && (delta.op === 'i0' || delta.op === 'r0')
            );
            
            if (insertsAndRemoves.length === 0) return;
            
            const playerIds = this.playerConnections.getAllPlayerIds();
            if (playerIds.length === 0) return;
            
            for (const playerId of playerIds) {
                const player = this.playerManager.getPlayer(playerId);
                if (!player || !player.viewGridPort || !player.viewGridPort.width || !player.viewGridPort.height) {
                    // No viewport, send all inserts/removes
                    const connection = this.playerConnections.getConnection(playerId);
                    if (connection && connection.socket && connection.socket.readyState === WebSocket.OPEN) {
                        try {
                            connection.socket.send(JSON.stringify({
                                type: 'delta',
                                payload: insertsAndRemoves
                            }));
                        } catch (error) {
                            console.error(`[MockServer] Error sending insert/remove to player ${playerId}:`, error);
                        }
                    }
                    continue;
                }
                
                // Filter by viewport
                const entitiesInJudgingArea = this.world.getEntitiesInJudgingArea(player.viewGridPort);
                const filteredDeltas = insertsAndRemoves.filter(delta => {
                    if (delta.op === 'i0') {
                        // Extract entity ID from insert delta
                        const entityId = delta.id;
                        return entitiesInJudgingArea.has(entityId);
                    } else if (delta.op === 'r0') {
                        const entityId = delta.id;
                        return entitiesInJudgingArea.has(entityId);
                    }
                    return false;
                });
                
                if (filteredDeltas.length > 0) {
                    const connection = this.playerConnections.getConnection(playerId);
                    if (connection && connection.socket && connection.socket.readyState === WebSocket.OPEN) {
                        try {
                            connection.socket.send(JSON.stringify({
                                type: 'delta',
                                payload: filteredDeltas
                            }));
                        } catch (error) {
                            console.error(`[MockServer] Error sending insert/remove to player ${playerId}:`, error);
                        }
                    }
                }
            }
        });
        
        // Handle snapshot requests
        this.wss.on('connection', (ws, req) => {
            // Snapshot is sent on connection (in hello handler above)
        });
        
        // Start the server
        this.server.listen(MOCK_PORT, () => {
            console.log(`[MockServer] WebSocket server listening on ws://localhost:${MOCK_PORT}`);
        });
    }
    
    stop() {
        if (this.wss) {
            this.wss.close();
            this.wss = null;
        }
        if (this.server) {
            this.server.close();
            this.server = null;
        }
        if (this.world) {
            this.world.stop();
        }
    }
}

module.exports = MockServer;

