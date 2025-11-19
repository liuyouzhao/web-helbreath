const http = require('http');
const WebSocket = require('ws');
const url = require('url');
const querystring = require('querystring');
const LoginHandler = require('./auth/LoginHandler');
const GameServer = require('./GameServer');
const BarrackServer = require('./BarrackServer');
const MockServer = require('./MockServer');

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

// Use GameServer (which uses MockWorld with random behavior)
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

barrackServer.start();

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
                // Handle character selection after login
                const { characterId, username } = data;
                if (characterId && playerId) {
                    // Load selected character and all other characters for this player
                    const usernameToUse = username || 'master';
                    
                    // Load all characters for this player
                    loginHandler.getAllPlayerCharacters(usernameToUse).then(allCharacters => {
                        if (!allCharacters || allCharacters.length === 0) {
                            console.warn(`[BarrackServer] No characters found for player ${usernameToUse}`);
                            return;
                        }
                        
                        // Find the selected character
                        const selectedCharacter = allCharacters.find(c => c.id === characterId);
                        if (!selectedCharacter) {
                            console.warn(`[BarrackServer] Selected character ${characterId} not found for player ${usernameToUse}`);
                            return;
                        }
                        
                        // Add all characters to the world at their database positions
                        let selectedEntityId = null;
                        for (const characterData of allCharacters) {
                            const entityId = barrackServer.addPlayerCharacter(playerId, characterData);
                            
                            // Remember the selected character's entity ID for camera binding
                            if (characterData.id === characterId) {
                                selectedEntityId = entityId;
                            }
                        }
                        
                        // Store selected character's entityId in player's character info for camera binding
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
                    }).catch(err => {
                        console.error(`[BarrackServer] Error loading characters for player ${usernameToUse}:`, err);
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
});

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
