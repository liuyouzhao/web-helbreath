const http = require('http');
const WebSocket = require('ws');
const MockWorld = require('./MockWorld');
const PlayerManager = require('./PlayerManager');
const PlayerConnections = require('./PlayerConnections');
const EventFactory = require('./events/EventFactory');
const DeltaProtocolBuilder = require('./network/DeltaProtocolBuilder');
const SyncValidator = require('./SyncValidator');

const PORT = 8088;

const world = new MockWorld({
    gridSize: 32,
    gridNumX: 512,
    gridNumY: 512,
    behaviorInterval: 500,
    updateInterval: 2000
});

const server = http.createServer();
const wss = new WebSocket.Server({ server });

const playerManager = new PlayerManager();
const playerConnections = new PlayerConnections();
const eventFactory = new EventFactory();
const deltaProtocolBuilder = new DeltaProtocolBuilder();
const syncValidator = new SyncValidator({
    maxPositionDiff: 5, // 最大允许位置差距5个grids
    validationInterval: 5000 // 每5秒验证一次
});

// 启动同步验证器
syncValidator.start(world, playerManager);

// Player ID counter
let playerIdCounter = 1;

// Cleanup stale connections and players periodically
setInterval(() => {
    const staleConnections = playerConnections.cleanupStaleConnections(60 * 1000); // 1 minute
    if (staleConnections.length > 0) {
        console.log(`[Server] Cleaned up ${staleConnections.length} stale connections`);
        // Also remove players for stale connections
        staleConnections.forEach(playerId => {
            playerManager.removePlayer(playerId);
            syncValidator.removeClientState(playerId);
        });
    }
    
    const stalePlayers = playerManager.cleanupStalePlayers(5 * 60 * 1000); // 5 minutes
    if (stalePlayers.length > 0) {
        console.log(`[Server] Cleaned up ${stalePlayers.length} stale players`);
    }
    
    // Cleanup stale client states in sync validator
    syncValidator.cleanupStaleClientStates(30 * 1000); // 30 seconds
}, 30 * 1000); // Run cleanup every 30 seconds

function broadcast(message) {
    playerConnections.broadcast(message);
}

wss.on('connection', (ws, req) => {
    // Generate unique player ID
    const playerId = `player_${playerIdCounter++}_${Date.now()}`;
    
    // Create player connection
    playerConnections.createConnection(playerId, {
        socket: ws,
        ip: req.socket.remoteAddress,
        port: req.socket.remotePort
    });

    // Initialize player state
    playerManager.upsertPlayer(playerId, {
        cameraLocation: { x: 0, y: 0 },
        viewGridPort: { left: 0, top: 0, width: 0, height: 0 },
        character: null
    });

    console.log(`[Server] Player ${playerId} connected from ${req.socket.remoteAddress}:${req.socket.remotePort}`);

    ws.on('close', () => {
        console.log(`[Server] Player ${playerId} disconnected`);
        playerConnections.deleteConnection(playerId);
        playerManager.removePlayer(playerId);
        syncValidator.removeClientState(playerId);
    });

    ws.on('error', (error) => {
        console.error(`[Server] WebSocket error for player ${playerId}:`, error);
        playerConnections.deleteConnection(playerId);
        playerManager.removePlayer(playerId);
        syncValidator.removeClientState(playerId);
    });

    ws.on('message', (msg) => {
        let packet = null;
        try {
            packet = JSON.parse(msg);
        } catch (err) {
            console.warn(`[Server] Received non-JSON message from player ${playerId}:`, err);
            return;
        }

        if (!packet || !packet.type) {
            return;
        }

        // Handle player messages
        switch (packet.type) {
            case 'playerOperation': {
                // Handle instant player operations
                const { operation } = packet;
                if (operation) {
                    playerManager.handlePlayerOperation(playerId, operation);
                    // Update heartbeat on operation
                    playerConnections.updateHeartbeat(playerId);
                }
                break;
            }
            case 'playerHeartbeat': {
                // Handle player heartbeat (regularly)
                playerConnections.updateHeartbeat(playerId);
                playerManager.updatePlayerStatus(playerId, {
                    lastHeartbeat: Date.now()
                });
                break;
            }
            case 'playerStatus': {
                // Handle player status update (regularly)
                const { status } = packet;
                if (status) {
                    // Update camera location if provided
                    if (status.cameraLocation) {
                        playerManager.updateCameraLocation(
                            playerId,
                            status.cameraLocation.x,
                            status.cameraLocation.y
                        );
                    }
                    // Update viewGridPort if provided
                    if (status.viewGridPort) {
                        const player = playerManager.getPlayer(playerId);
                        const oldViewGridPort = player && player.viewGridPort;
                        
                        playerManager.updateViewGridPort(
                            playerId,
                            status.viewGridPort.left,
                            status.viewGridPort.top,
                            status.viewGridPort.width,
                            status.viewGridPort.height
                        );
                        
                        // CRITICAL: When viewport changes, check for entities that newly entered judging area
                        // and send their complete state update immediately to prevent sync issues
                        // Note: We don't need to check for inserts - inserts are only sent when:
                        // 1. New characters are spawned
                        // 2. New player connects (initial snapshot)
                        // If entity is in judging area, client should already have received insert
                        if (oldViewGridPort && oldViewGridPort.width && oldViewGridPort.height) {
                            const oldJudgingArea = world.getEntitiesInJudgingArea(oldViewGridPort);
                            const newJudgingArea = world.getEntitiesInJudgingArea(status.viewGridPort);
                            
                            // Find entities that newly entered judging area
                            const newlyEnteredEntities = [];
                            for (const entityId of newJudgingArea) {
                                if (!oldJudgingArea.has(entityId)) {
                                    const entity = world.entities.get(entityId);
                                    if (entity) {
                                        // Send complete state update for entities that newly entered judging area
                                        newlyEnteredEntities.push({
                                            character: entity,
                                            updatedFields: ['g', 'd', 's', 'p'] // Send all fields for complete sync
                                        });
                                    }
                                }
                            }
                            
                            // Send updates for newly entered entities
                            if (newlyEnteredEntities.length > 0) {
                                const updateEvents = eventFactory.createUpdateEventsFromCharacters(newlyEnteredEntities);
                                for (const { character, updatedFields } of newlyEnteredEntities) {
                                    const characterUpdateEvents = updateEvents.filter(event => event.objectId === character.id);
                                    const deltas = deltaProtocolBuilder.buildDeltasFromEvents(characterUpdateEvents);
                                    
                                    if (deltas.length > 0) {
                                        const connection = playerConnections.getConnection(playerId);
                                        if (connection && connection.socket && connection.socket.readyState === WebSocket.OPEN) {
                                            try {
                                                connection.socket.send(JSON.stringify({
                                                    type: 'delta',
                                                    payload: deltas
                                                }));
                                            } catch (error) {
                                                console.error(`[Server] Error sending viewport-change update to player ${playerId}:`, error);
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                    // Update character if provided
                    if (status.character) {
                        playerManager.updateCharacter(playerId, status.character);
                    }
                    // Update general status
                    playerManager.updatePlayerStatus(playerId, status);
                    // Update heartbeat
                    playerConnections.updateHeartbeat(playerId);
                }
                break;
            }
            case 'syncState': {
                // Handle client sync state update (for validation)
                const { characters } = packet;
                if (Array.isArray(characters)) {
                    syncValidator.updateClientState(playerId, characters);
                }
                break;
            }
            case 'command': {
                // Handle admin/command messages (legacy support)
                const { command, payload = {} } = packet;
                switch (command) {
                    case 'spawn': {
                        const count = Math.max(1, Math.min(2000, Number(payload.count) || 0));
                        const centerGX = typeof payload.centerGX === 'number' ? payload.centerGX : undefined;
                        const centerGY = typeof payload.centerGY === 'number' ? payload.centerGY : undefined;
                        const radiusX = typeof payload.radiusX === 'number' ? payload.radiusX : undefined;
                        const radiusY = typeof payload.radiusY === 'number' ? payload.radiusY : undefined;
                        world.spawn(count, centerGX, centerGY, radiusX, radiusY);
                        break;
                    }
                    case 'start':
                        world.start();
                        break;
                    case 'stop':
                        world.stop();
                        break;
                    case 'clear':
                        world.clear();
                        break;
                    default:
                        break;
                }
                break;
            }
            default:
                break;
        }
    });

    // Send hello message with player ID
    ws.send(JSON.stringify({
        type: 'hello',
        payload: {
            playerId,
            gridSize: world.gridSize,
            gridNumX: world.gridNumX,
            gridNumY: world.gridNumY
        }
    }));

    // Send initial snapshot
    const snapshot = world.getSnapshot();
    if (snapshot.length) {
        ws.send(JSON.stringify({
            type: 'delta',
            payload: snapshot
        }));
        
        // Initialize visible entity set with all entities from snapshot
        // Since this is the initial connection, all entities in the snapshot are "newly visible"
        const initialEntityIds = new Set(snapshot.map(delta => delta.id).filter(id => id !== undefined));
        playerManager.setVisibleEntityIds(playerId, initialEntityIds);
        // Mark all entities from snapshot as having received inserts (they're in the snapshot)
        playerManager.markEntitiesInsertSent(playerId, initialEntityIds);
    }
});

// Handle character updates: loop charactersHavingDeltas, then players, send u deltas
world.on('charactersHavingDeltas', (charactersHavingDeltas) => {
    if (!charactersHavingDeltas || charactersHavingDeltas.length === 0) return;
    
    const playerIds = playerConnections.getAllPlayerIds();
    if (playerIds.length === 0) return;
    
    // 使用EventFactory从characters创建更新事件
    const updateEvents = eventFactory.createUpdateEventsFromCharacters(charactersHavingDeltas);
    
    // For each character that has deltas
    for (const { character, updatedFields } of charactersHavingDeltas) {
        if (!character || !character.id || !updatedFields || updatedFields.length === 0) continue;
        
        // Loop all players
        for (const playerId of playerIds) {
            const player = playerManager.getPlayer(playerId);
            if (!player || !player.viewGridPort || !player.viewGridPort.width || !player.viewGridPort.height) {
                continue;
            }
            
            // Check if character is in player's viewport * 2 area (judging area)
            const entitiesInJudgingArea = world.getEntitiesInJudgingArea(player.viewGridPort);
            if (!entitiesInJudgingArea.has(character.id)) {
                continue; // Character not in this player's judging area
            }
            
            // 过滤出该character的更新事件
            const characterUpdateEvents = updateEvents.filter(event => event.objectId === character.id);
            
            // 使用DeltaProtocolBuilder将事件转换为delta协议
            const deltas = deltaProtocolBuilder.buildDeltasFromEvents(characterUpdateEvents);
            
            // Send deltas to player
            if (deltas.length > 0) {
                const connection = playerConnections.getConnection(playerId);
                if (connection && connection.socket && connection.socket.readyState === WebSocket.OPEN) {
                    try {
                        // 检查是否有位置更新（用于调试）
                        // const hasPositionUpdate = deltas.some(d => d.op === 'ug');
                        // if (hasPositionUpdate) {
                        //     const posDelta = deltas.find(d => d.op === 'ug');
                        //     if (posDelta) {
                        //         const gridX = (posDelta.value >>> 16) & 0xFFFF;
                        //         const gridY = posDelta.value & 0xFFFF;
                        //         console.debug(`[Server] 发送位置更新到 ${playerId}: entity=${character.id}, 位置=(${gridX}, ${gridY}), 当前服务端位置=(${character.gridX}, ${character.gridY})`);
                        //     }
                        // }
                        
                        connection.socket.send(JSON.stringify({
                            type: 'delta',
                            payload: deltas
                        }));
                    } catch (error) {
                        console.error(`[Server] Error sending delta to player ${playerId}:`, error);
                    }
                }
            }
        }
    }
});

// Handle inserts (only when new characters are spawned) and removes (only when characters are deleted)
world.on('delta', (deltas) => {
    if (!deltas || deltas.length === 0) return;
    
    // Filter to only inserts (i0) and removes (r0)
    const insertsAndRemoves = deltas.filter(delta => 
        delta && (delta.op === 'i0' || delta.op === 'r0')
    );
    
    if (insertsAndRemoves.length === 0) return;
    
    const playerIds = playerConnections.getAllPlayerIds();
    if (playerIds.length === 0) return;
    
    // Send inserts/removes to all players (they will filter on client side if needed)
    // Or we can filter by viewport here too - let's filter by viewport for consistency
    for (const playerId of playerIds) {
        const player = playerManager.getPlayer(playerId);
        if (!player || !player.viewGridPort || !player.viewGridPort.width || !player.viewGridPort.height) {
            // No viewport, send all inserts/removes (fallback)
            const connection = playerConnections.getConnection(playerId);
            if (connection && connection.socket && connection.socket.readyState === WebSocket.OPEN) {
                try {
                    connection.socket.send(JSON.stringify({
                        type: 'delta',
                        payload: insertsAndRemoves
                    }));
                } catch (error) {
                    console.error(`[Server] Error sending insert/remove to player ${playerId}:`, error);
                }
            }
            continue;
        }
        
        // Filter inserts/removes by judging area
        const filtered = [];
        for (const delta of insertsAndRemoves) {
            if (delta.op === 'r0') {
                // Always send removes
                filtered.push(delta);
            } else if (delta.op === 'i0') {
                // Check if insert is in judging area
                if (delta.value && Array.isArray(delta.value) && delta.value.length >= 4) {
                    const gridX = (delta.value[0] << 8) | delta.value[1];
                    const gridY = (delta.value[2] << 8) | delta.value[3];
                    const entitiesInJudgingArea = world.getEntitiesInJudgingArea(player.viewGridPort);
                    // For inserts, check if the position is in judging area
                    // We can also check by getting all entities in judging area and seeing if this ID is there
                    // But since it's a new insert, we need to check by position
                    const viewportRight = player.viewGridPort.left + player.viewGridPort.width - 1;
                    const viewportBottom = player.viewGridPort.top + player.viewGridPort.height - 1;
                    const viewportCenterX = (player.viewGridPort.left + viewportRight) / 2;
                    const viewportCenterY = (player.viewGridPort.top + viewportBottom) / 2;
                    const judgingLeft = Math.floor(viewportCenterX - player.viewGridPort.width);
                    const judgingTop = Math.floor(viewportCenterY - player.viewGridPort.height);
                    const judgingRight = Math.floor(viewportCenterX + player.viewGridPort.width - 1);
                    const judgingBottom = Math.floor(viewportCenterY + player.viewGridPort.height - 1);
                    
                    if (gridX >= judgingLeft && gridX <= judgingRight && 
                        gridY >= judgingTop && gridY <= judgingBottom) {
                        filtered.push(delta);
                    }
                }
            }
        }
        
        if (filtered.length > 0) {
            const connection = playerConnections.getConnection(playerId);
            if (connection && connection.socket && connection.socket.readyState === WebSocket.OPEN) {
                try {
                    connection.socket.send(JSON.stringify({
                        type: 'delta',
                        payload: filtered
                    }));
                } catch (error) {
                    console.error(`[Server] Error sending insert/remove to player ${playerId}:`, error);
                }
            }
        }
    }
});

server.listen(PORT, () => {
    console.log(`[MockServer] WebSocket server listening on ws://localhost:${PORT}`);
});


