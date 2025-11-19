const http = require('http');
const WebSocket = require('ws');
const url = require('url');
const querystring = require('querystring');
const LoginHandler = require('./auth/LoginHandler');
const GameServer = require('./GameServer');
const BarrackServer = require('./BarrackServer');
const MockServer = require('./MockServer');
const WarbandDAO = require('./dao/WarbandDAO');
const CharactersInWarbandDAO = require('./dao/CharactersInWarbandDAO');

const PORT = 8088;
const HTTP_PORT = 8080;

// Initialize login handler
const loginHandler = new LoginHandler({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'helbeathe',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres'
});

// Initialize DAOs
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'helbeathe',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres'
};
const warbandDAO = new WarbandDAO(dbConfig);
const charactersInWarbandDAO = new CharactersInWarbandDAO(dbConfig);

// Use GameServer (which uses GameWorld with random behavior)
const gameServer = new GameServer();
const barrackServer = new BarrackServer();
// HTTP server for login endpoint
const httpServer = http.createServer(async (req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // Handle OPTIONS preflight
    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }

    const parsedUrl = url.parse(req.url, true);
    const path = parsedUrl.pathname;

    // Login endpoint
    if (path === '/api/login' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => {
            body += chunk.toString();
        });
        req.on('end', async () => {
            try {
                const data = JSON.parse(body);
                const { username, password } = data;

                if (!username || !password) {
                    res.writeHead(400, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({ success: false, error: 'Username and password are required' }));
                    return;
                }

                const result = await loginHandler.authenticate(username, password);

                if (result.success) {
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify(result));
                } else {
                    res.writeHead(401, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify(result));
                }
            } catch (error) {
                console.error('[HTTP Server] Login error:', error);
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: false, error: 'Internal server error' }));
            }
        });
    } else if (path === '/api/warband' && req.method === 'GET') {
        // Get warband for logged in player
        const queryParams = querystring.parse(parsedUrl.query);
        const playerId = queryParams.playerId;
        
        if (!playerId) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: false, error: 'playerId is required' }));
            return;
        }
        
        try {
            const warband = await warbandDAO.getByPlayerId(parseInt(playerId));
            if (!warband) {
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: false, error: 'No warband found' }));
                return;
            }
            
            // Get all characters in warband
            const characterIds = await charactersInWarbandDAO.getCharactersByWarbandId(warband.id);
            
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({
                success: true,
                warband: warband,
                characterIds: characterIds
            }));
        } catch (error) {
            console.error('[HTTP Server] Get warband error:', error);
            res.writeHead(500, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ success: false, error: 'Internal server error' }));
        }
    } else {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Not found' }));
    }
});

// Start HTTP server
httpServer.listen(HTTP_PORT, () => {
    console.log(`[HTTP Server] Login server listening on http://localhost:${HTTP_PORT}`);
});

// Start GameServer (this will handle WebSocket connections on PORT)
gameServer.start();

// Store login handler reference in both servers for character selection
gameServer.loginHandler = loginHandler;
barrackServer.loginHandler = loginHandler;

// Modify GameServer's connection handler to support character selection
const originalOnConnection = gameServer.wss.listeners('connection')[0];
gameServer.wss.removeAllListeners('connection');

gameServer.wss.on('connection', (ws, req) => {
    // Call original handler first (this sets up player connection and sends hello/snapshot)
    originalOnConnection(ws, req);
    
    // Get playerId from the connection (it's set in the original handler)
    // We need to find it from the playerConnections - get the most recent one
    let playerId = null;
    const allPlayerIds = gameServer.playerConnections.getAllPlayerIds();
    if (allPlayerIds.length > 0) {
        // Get the last one (most recent connection)
        playerId = allPlayerIds[allPlayerIds.length - 1];
    }
    
    // Override message handler to add selectCharacter support
    const originalOnMessage = ws.listeners('message')[0];
    ws.removeAllListeners('message');
    
    ws.on('message', (msg) => {
        try {
            const data = JSON.parse(msg);
            
            if (data.type === 'selectCharacter') {
                // Handle character selection after login
                const { characterId, username } = data;
                if (characterId && playerId) {
                    // Load selected character and all other characters for this player
                    const usernameToUse = username || 'master'; // Default to 'master' if not provided
                    
                    // Load all characters for this player
                    loginHandler.getAllPlayerCharacters(usernameToUse).then(allCharacters => {
                        if (!allCharacters || allCharacters.length === 0) {
                            console.warn(`[Server] No characters found for player ${usernameToUse}`);
                            return;
                        }
                        
                        // Find the selected character
                        const selectedCharacter = allCharacters.find(c => c.id === characterId);
                        if (!selectedCharacter) {
                            console.warn(`[Server] Selected character ${characterId} not found for player ${usernameToUse}`);
                            return;
                        }
                        
                        // Add all characters to the world at their database positions
                        let selectedEntityId = null;
                        for (const characterData of allCharacters) {
                            const entityId = gameServer.addPlayerCharacter(playerId, characterData);
                            
                            // Remember the selected character's entity ID for camera binding
                            if (characterData.id === characterId) {
                                selectedEntityId = entityId;
                            }
                        }
                        
                        // Store selected character's entityId in player's character info for camera binding
                        if (selectedEntityId) {
                            const player = gameServer.playerManager.getPlayer(playerId);
                            if (player) {
                                player.characterEntityId = selectedEntityId;
                            }
                        }
                    }).catch(err => {
                        console.error(`[Server] Error loading characters for player ${usernameToUse}:`, err);
                    });
                } else if (!characterId && playerId) {
                    // If no characterId provided, randomly select one from player's characters
                    const usernameToUse = username || 'master';
                    loginHandler.getAllPlayerCharacters(usernameToUse).then(allCharacters => {
                        if (allCharacters && allCharacters.length > 0) {
                            // Randomly select a character
                            const randomIndex = Math.floor(Math.random() * allCharacters.length);
                            const randomCharacter = allCharacters[randomIndex];
                            
                            // Add all characters to the world
                            let selectedEntityId = null;
                            for (const characterData of allCharacters) {
                                const entityId = gameServer.addPlayerCharacter(playerId, characterData);
                                
                                if (characterData.id === randomCharacter.id) {
                                    selectedEntityId = entityId;
                                }
                            }
                            
                            // Store selected character's entityId
                            if (selectedEntityId) {
                                const player = gameServer.playerManager.getPlayer(playerId);
                                if (player) {
                                    player.characterEntityId = selectedEntityId;
                                }
                            }
                        }
                    }).catch(err => {
                        console.error(`[Server] Error getting player characters:`, err);
                    });
                }
            } else {
                // Call original handler for other messages
                if (originalOnMessage) {
                    originalOnMessage(msg);
                }
            }
        } catch (error) {
            // If not JSON, call original handler
            if (originalOnMessage) {
                originalOnMessage(msg);
            }
        }
    });
});

// Start BarrackServer (async - loads map file)
// After it starts, modify its connection handler
(async () => {
    try {
        await barrackServer.start();
        
        // Now that BarrackServer is started, we can access wss
        // Modify BarrackServer's connection handler to support character selection
        const originalBarrackOnConnection = barrackServer.wss.listeners('connection')[0];
        barrackServer.wss.removeAllListeners('connection');

barrackServer.wss.on('connection', (ws, req) => {
    // Call original handler first (this sets up player connection and sends hello/snapshot)
    originalBarrackOnConnection(ws, req);
    
    // Get playerId from the connection (it's set in the original handler)
    let playerId = null;
    const allPlayerIds = barrackServer.playerConnections.getAllPlayerIds();
    if (allPlayerIds.length > 0) {
        // Get the last one (most recent connection)
        playerId = allPlayerIds[allPlayerIds.length - 1];
    }
    
    // Override message handler to add selectCharacter support
    const originalOnMessage = ws.listeners('message')[0];
    ws.removeAllListeners('message');
    
    ws.on('message', (msg) => {
        try {
            const data = JSON.parse(msg);
            
            if (data.type === 'selectCharacter') {
                // Handle character selection after login - load warband characters in barrack map
                const { characterId, username } = data;
                if (characterId && playerId) {
                    const usernameToUse = username || 'master';
                    
                    // Get player ID from username
                    loginHandler.pool.query('SELECT id FROM players WHERE username = $1', [usernameToUse])
                        .then(playerResult => {
                            if (playerResult.rows.length === 0) {
                                console.warn(`[BarrackServer] Player ${usernameToUse} not found`);
                                return;
                            }
                            const dbPlayerId = playerResult.rows[0].id;
                            
                            // Get warband for this player
                            return warbandDAO.getByPlayerId(dbPlayerId);
                        })
                        .then(warband => {
                            if (!warband) {
                                console.warn(`[BarrackServer] No warband found for player ${usernameToUse}`);
                                return;
                            }
                            
                            // Get all characters in warband
                            return charactersInWarbandDAO.getCharactersByWarbandId(warband.id)
                                .then(characterIds => ({ warband, characterIds }));
                        })
                        .then(async ({ warband, characterIds }) => {
                            if (!characterIds || characterIds.length === 0) {
                                console.warn(`[BarrackServer] No characters in warband`);
                                return;
                            }
                            
                            // Get barrack map ID
                            const mapResult = await loginHandler.pool.query(
                                'SELECT id FROM maps WHERE name = $1',
                                ['barrack']
                            );
                            
                            if (mapResult.rows.length === 0) {
                                console.warn(`[BarrackServer] Barrack map not found`);
                                return;
                            }
                            const barrackMapId = mapResult.rows[0].id;
                            
                            // Get characters in barrack map from character_maps
                            const mapCharsResult = await loginHandler.pool.query(
                                'SELECT character_id FROM character_maps WHERE map_id = $1 AND character_id = ANY($2)',
                                [barrackMapId, characterIds]
                            );
                            
                            const charactersInBarrack = mapCharsResult.rows.map(row => row.character_id);
                            
                            if (charactersInBarrack.length === 0) {
                                console.warn(`[BarrackServer] No characters in barrack map for warband`);
                                return;
                            }
                            
                            // Load character data for characters in barrack
                            const charsResult = await loginHandler.pool.query(`
                                SELECT 
                                    id, player_id, name, type, gender, skin,
                                    x, y, direction,
                                    profile, location, guild_name, guild_guid, guild_rank,
                                    mode,
                                    level, exp, hp, max_hp, mp, max_mp, sp, max_sp,
                                    str, int, vit, dex, mag, chr, luck,
                                    map_name, items,
                                    appr1, appr2, appr3, appr4, appr_color
                                FROM characters
                                WHERE id = ANY($1)
                            `, [charactersInBarrack]);
                            
                            // Convert to character objects
                            const characters = charsResult.rows.map(row => ({
                                id: row.id,
                                playerId: row.player_id,
                                name: row.name,
                                type: row.type,
                                gender: row.gender,
                                skin: row.skin,
                                x: row.x,
                                y: row.y,
                                direction: row.direction,
                                profile: row.profile,
                                location: row.location,
                                guildName: row.guild_name,
                                guildGUID: row.guild_guid,
                                guildRank: row.guild_rank,
                                mode: row.mode,
                                level: row.level,
                                exp: row.exp,
                                hp: row.hp,
                                maxHp: row.max_hp,
                                mp: row.mp,
                                maxMp: row.max_mp,
                                sp: row.sp,
                                maxSp: row.max_sp,
                                str: row.str,
                                int: row.int,
                                vit: row.vit,
                                dex: row.dex,
                                mag: row.mag,
                                chr: row.chr,
                                luck: row.luck,
                                mapName: row.map_name,
                                items: row.items || [],
                                appr1: row.appr1,
                                appr2: row.appr2,
                                appr3: row.appr3,
                                appr4: row.appr4,
                                apprColor: row.appr_color
                            }));
                            
                            // Find the lead character (should be the selected one)
                            const leadCharacter = characters.find(c => c.id === warband.leadId);
                            if (!leadCharacter) {
                                console.warn(`[BarrackServer] Lead character ${warband.leadId} not found in barrack map`);
                                return;
                            }
                            
                            // First, remove any existing entities for this player to avoid duplicates
                            const entitiesToRemove = [];
                            for (const [entityId, entity] of barrackServer.world.entities.entries()) {
                                if (entity.playerId === playerId) {
                                    entitiesToRemove.push(entityId);
                                }
                            }
                            for (const entityId of entitiesToRemove) {
                                const entity = barrackServer.world.entities.get(entityId);
                                if (entity) {
                                    // Clear grid position
                                    const index = entity.gridY * barrackServer.world.gridNumX + entity.gridX;
                                    if (barrackServer.world.grid[index] === entityId) {
                                        barrackServer.world.grid[index] = 0;
                                    }
                                    // Remove entity
                                    barrackServer.world.entities.delete(entityId);
                                }
                            }
                            if (entitiesToRemove.length > 0) {
                                console.log(`[BarrackServer] Removed ${entitiesToRemove.length} existing entities for player ${playerId}`);
                            }
                            
                            // Add all characters in barrack to the world at their database positions
                            let leadEntityId = null;
                            const addedEntityIds = [];
                            for (const characterData of characters) {
                                const entityId = barrackServer.addPlayerCharacter(playerId, characterData, false); // Don't send immediately
                                addedEntityIds.push({ characterId: characterData.id, name: characterData.name, entityId });
                                
                                // Remember the lead character's entity ID for camera binding
                                if (characterData.id === warband.leadId) {
                                    leadEntityId = entityId;
                                }
                            }
                            
                            console.log(`[BarrackServer] Loaded ${characters.length} characters from warband in barrack map`);
                            console.log(`[BarrackServer] Added entities:`, addedEntityIds.map(e => `${e.name}(charId:${e.characterId}, entityId:${e.entityId})`).join(', '));
                            
                            // Store lead character's entityId in player's character info for camera binding
                            if (leadEntityId) {
                                const player = barrackServer.playerManager.getPlayer(playerId);
                                if (player) {
                                    player.characterEntityId = leadEntityId;
                                }
                            }
                            
                            // Send snapshot with only warband characters (filter by characterId)
                            const connection = barrackServer.playerConnections.getConnection(playerId);
                            if (connection && connection.socket && connection.socket.readyState === WebSocket.OPEN) {
                                // Get character IDs from warband
                                const warbandCharacterIds = new Set(characters.map(c => c.id));
                                console.log(`[BarrackServer] Warband has ${warbandCharacterIds.size} character IDs:`, Array.from(warbandCharacterIds).slice(0, 10).join(', '), '...');
                                
                                // Build snapshot only for warband characters
                                const snapshot = [];
                                let entitiesWithCharacterId = 0;
                                let entitiesInWarband = 0;
                                for (const entity of barrackServer.world.entities.values()) {
                                    if (entity.characterId) {
                                        entitiesWithCharacterId++;
                                        if (warbandCharacterIds.has(entity.characterId)) {
                                            entitiesInWarband++;
                                            const payload = new Uint8Array(21);
                                            payload[0] = (entity.gridX >> 8) & 0xFF;
                                            payload[1] = entity.gridX & 0xFF;
                                            payload[2] = (entity.gridY >> 8) & 0xFF;
                                            payload[3] = entity.gridY & 0xFF;
                                            payload[4] = entity.gender.charCodeAt(0);
                                            payload[5] = entity.skin.charCodeAt(0);
                                            payload[6] = (entity.appr1 >> 8) & 0xFF;
                                            payload[7] = entity.appr1 & 0xFF;
                                            payload[8] = (entity.appr2 >> 8) & 0xFF;
                                            payload[9] = entity.appr2 & 0xFF;
                                            payload[10] = (entity.appr3 >> 8) & 0xFF;
                                            payload[11] = entity.appr3 & 0xFF;
                                            payload[12] = (entity.appr4 >> 8) & 0xFF;
                                            payload[13] = entity.appr4 & 0xFF;
                                            payload[14] = (entity.apprColor >>> 24) & 0xFF;
                                            payload[15] = (entity.apprColor >>> 16) & 0xFF;
                                            payload[16] = (entity.apprColor >>> 8) & 0xFF;
                                            payload[17] = entity.apprColor & 0xFF;
                                            payload[18] = entity.direction & 0xFF;
                                            payload[19] = entity.pose & 0xFF;
                                            payload[20] = entity.speed & 0xFF;
                                            snapshot.push({ id: entity.id, op: 'i0', value: Array.from(payload) });
                                        }
                                    }
                                }
                                
                                console.log(`[BarrackServer] World has ${barrackServer.world.entities.size} total entities`);
                                console.log(`[BarrackServer] Entities with characterId: ${entitiesWithCharacterId}, In warband: ${entitiesInWarband}`);
                                console.log(`[BarrackServer] Sending snapshot with ${snapshot.length} warband characters to player ${playerId}`);
                                if (snapshot && snapshot.length > 0) {
                                    connection.socket.send(JSON.stringify({
                                        type: 'delta',
                                        payload: snapshot
                                    }));
                                    
                                    // Initialize visible entity set with warband entities
                                    const initialEntityIds = new Set(snapshot.map(delta => delta.id).filter(id => id !== undefined));
                                    barrackServer.playerManager.setVisibleEntityIds(playerId, initialEntityIds);
                                    barrackServer.playerManager.markEntitiesInsertSent(playerId, initialEntityIds);
                                } else {
                                    console.warn(`[BarrackServer] Snapshot is empty! No warband characters found in world.`);
                                }
                            } else {
                                console.warn(`[BarrackServer] Connection not available or socket not open for player ${playerId}`);
                            }
                            
                            // Send playerCharacterEntityId message to client for camera binding
                            if (leadEntityId && connection && connection.socket && connection.socket.readyState === WebSocket.OPEN) {
                                setTimeout(() => {
                                    if (connection.socket && connection.socket.readyState === WebSocket.OPEN) {
                                        connection.socket.send(JSON.stringify({
                                            type: 'playerCharacterEntityId',
                                            entityId: leadEntityId
                                        }));
                                        console.log(`[BarrackServer] Sent playerCharacterEntityId ${leadEntityId} to player ${playerId}`);
                                    }
                                }, 200); // Small delay to ensure snapshot is processed first
                            }
                        })
                        .catch(err => {
                            console.error(`[BarrackServer] Error loading warband characters:`, err);
                        });
                } else if (!characterId && playerId) {
                    // If no characterId provided, randomly select one from player's characters
                    const usernameToUse = username || 'master';
                    loginHandler.getAllPlayerCharacters(usernameToUse).then(allCharacters => {
                        if (allCharacters && allCharacters.length > 0) {
                            // Randomly select a character
                            const randomIndex = Math.floor(Math.random() * allCharacters.length);
                            const randomCharacter = allCharacters[randomIndex];
                            
                            // Add all characters to the world
                            let selectedEntityId = null;
                            for (const characterData of allCharacters) {
                                const entityId = barrackServer.addPlayerCharacter(playerId, characterData);
                                
                                if (characterData.id === randomCharacter.id) {
                                    selectedEntityId = entityId;
                                }
                            }
                            
                            // Store selected character's entityId
                            if (selectedEntityId) {
                                const player = barrackServer.playerManager.getPlayer(playerId);
                                if (player) {
                                    player.characterEntityId = selectedEntityId;
                                }
                            }
                            
                            // Send snapshot with all characters
                            const connection = barrackServer.playerConnections.getConnection(playerId);
                            if (connection && connection.socket && connection.socket.readyState === WebSocket.OPEN) {
                                const snapshot = barrackServer.world.getSnapshot();
                                if (snapshot && snapshot.length > 0) {
                                    connection.socket.send(JSON.stringify({
                                        type: 'delta',
                                        payload: snapshot
                                    }));
                                }
                            }
                        }
                    }).catch(err => {
                        console.error(`[BarrackServer] Error getting player characters:`, err);
                    });
                }
            } else {
                // Call original handler for other messages
                if (originalOnMessage) {
                    originalOnMessage(msg);
                }
            }
        } catch (error) {
            // If not JSON, call original handler
            if (originalOnMessage) {
                originalOnMessage(msg);
            }
        }
    });
    }); // Close barrackServer.wss.on('connection', ...)
    } catch (error) {
        console.error('[Server] Failed to start BarrackServer:', error);
        process.exit(1);
    }
})();

// Start MockServer on separate port for testing
const mockServer = new MockServer();
mockServer.start();

// Graceful shutdown
process.on('SIGINT', async () => {
    console.log('\n[Server] Shutting down...');
    await loginHandler.close();
    httpServer.close();
    gameServer.stop();
    barrackServer.stop();
    mockServer.stop();
    process.exit(0);
});
