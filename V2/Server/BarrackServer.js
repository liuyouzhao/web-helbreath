const http = require('http');
const WebSocket = require('ws');
const MockWorld = require('./MockWorld');
const PlayerManager = require('./PlayerManager');
const PlayerConnections = require('./PlayerConnections');
const EventFactory = require('./events/EventFactory');
const DeltaProtocolBuilder = require('./network/DeltaProtocolBuilder');

const GAME_PORT = 8090; // Barrack server WebSocket port (do not change)

class BarrackServer {
    constructor() {
        this.world = new MockWorld({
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
            const playerId = `player_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
            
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
            
            // Handle player status updates and character selection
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
                    } else if (data.type === 'selectCharacter') {
                        // Handle character selection - will be handled by server.js
                        // This is just a placeholder, actual handling is in server.js
                    }
                } catch (error) {
                    // Ignore parse errors
                }
            });
            
            ws.on('error', (error) => {
                console.error(`[BarrackServer] WebSocket error for player ${playerId}:`, error);
            });
            
            ws.on('close', () => {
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
            
            // If immediate, send right away (shouldn't happen for MockWorld, but keep for consistency)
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
                                    console.error(`[BarrackServer] Error sending delta to player ${playerId}:`, error);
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
                                console.error(`[BarrackServer] Error sending delta to player ${playerId}:`, error);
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
                            console.error(`[BarrackServer] Error sending insert/remove to player ${playerId}:`, error);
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
                            console.error(`[BarrackServer] Error sending insert/remove to player ${playerId}:`, error);
                        }
                    }
                }
            }
        });
        
        // Start the world (this will start random behavior)
        this.world.start();
        
        // Start the server
        this.server.listen(GAME_PORT, () => {
            console.log(`[BarrackServer] WebSocket server listening on ws://localhost:${GAME_PORT}`);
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
    
    /**
     * Add a character to the world for a player
     * @param {string} playerId - Player ID
     * @param {Object} characterData - Character data from database
     */
    addPlayerCharacter(playerId, characterData) {
        // Calculate grid position from world coordinates
        const gridX = Math.floor((characterData.x || 0) / this.world.gridSize);
        const gridY = Math.floor((characterData.y || 0) / this.world.gridSize);
        
        // Clamp to world bounds
        const clampedGridX = Math.max(0, Math.min(this.world.gridNumX - 1, gridX));
        const clampedGridY = Math.max(0, Math.min(this.world.gridNumY - 1, gridY));
        
        const entityId = this.world.dynamicIdCounter++;
        const index = clampedGridY * this.world.gridNumX + clampedGridX;
        
        // Build insert payload
        const payload = this.world._buildInsertPayload({
            gender: characterData.gender,
            skin: characterData.skin,
            appr1: characterData.appr1 || 0,
            appr2: characterData.appr2 || 0,
            appr3: characterData.appr3 || 0,
            appr4: characterData.appr4 || 0,
            apprColor: characterData.apprColor || 0
        }, clampedGridX, clampedGridY);
        
        // Create entity in world
        const entity = {
            id: entityId,
            playerId: playerId, // Link to player
            gridX: clampedGridX,
            gridY: clampedGridY,
            direction: characterData.direction || 4,
            pose: 0, // Peaceful idle
            speed: 0,
            speedMultiplier: 0,
            gender: characterData.gender === 'female' ? 'f' : 'm',
            skin: characterData.skin === 'yellow' ? 'y' : (characterData.skin === 'black' ? 'b' : 'w'),
            appr1: (characterData.appr1 || 0) >>> 0,
            appr2: (characterData.appr2 || 0) >>> 0,
            appr3: (characterData.appr3 || 0) >>> 0,
            appr4: (characterData.appr4 || 0) >>> 0,
            apprColor: (characterData.apprColor || 0) >>> 0,
            updateTimer: this.world.updateInterval,
            movementTimer: 0
        };
        
        this.world.entities.set(entityId, entity);
        
        // Set grid position
        this.world.grid[index] = entityId;
        
        // Send insert delta to all connected players
        const delta = {
            id: entityId,
            op: 'i0',
            value: Array.from(payload)
        };
        
        const playerIds = this.playerConnections.getAllPlayerIds();
        for (const pid of playerIds) {
            const connection = this.playerConnections.getConnection(pid);
            if (connection && connection.socket && connection.socket.readyState === WebSocket.OPEN) {
                try {
                    connection.socket.send(JSON.stringify({
                        type: 'delta',
                        payload: [delta]
                    }));
                } catch (error) {
                    console.error(`[BarrackServer] Error sending character insert to player ${pid}:`, error);
                }
            }
        }
        
        return entityId;
    }
}

module.exports = BarrackServer;

