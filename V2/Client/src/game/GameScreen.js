class GameScreen {

    constructor(ctx, mapName, mountElement = null, options = {}) {
        this.ctx = ctx;
        this.mapName = mapName;
        // mountElement is optional - if provided, PixiJS canvas will be appended to it
        // If null, canvas will be created but not automatically added to DOM
        // You can access it via gameScreen.stage.app.canvas and mount it manually if needed
        this.mountElement = mountElement;
        
        // Grid size is constant
        const GRID_SIZE = 32;
        this.GRID_SIZE = GRID_SIZE;
        
        // Initialize Map system (will be initialized in start method after stage is ready)
        this.map = null;
        
        // Grid dimensions will be set from map data in start method
        // Do NOT initialize camera or manager here - they need correct map dimensions
        
        // Get selected character from sessionStorage
        const selectedCharacterData = sessionStorage.getItem('selectedCharacter');
        if (!selectedCharacterData) {
            throw new Error('No selected character found in sessionStorage');
        }
        this.selectedCharacter = JSON.parse(selectedCharacterData);
        
        // Camera and manager will be initialized in start method after map is loaded
        this.camera = null;
        this.manager = null;
        
        // Initialize sprite managers
        this.CHARACTER_SPRITE_MANAGER = new CharacterSpriteManager();
        this.EQUIPMENTS_SPRITE_MANAGER = new EquipmentsSpriteManager();
        
        // Initialize sprite pools (required by rendering systems)
        // These need to be global because they're accessed via window.PIXI_SPRITE_POOL
        const SPRITE_POOL_MANAGER = new SpritePoolManager();
        window.PIXI_SPRITE_POOL = {
            get() { return SPRITE_POOL_MANAGER.get('normal'); },
            release(sprite) { SPRITE_POOL_MANAGER.release(sprite, 'normal'); }
        };
        window.PIXI_SHADOW_SPRITE_POOL = {
            get() { return SPRITE_POOL_MANAGER.get('shadow'); },
            release(sprite) { SPRITE_POOL_MANAGER.release(sprite, 'shadow'); }
        };
        
        // Expose sprite managers globally (required by EquipmentsDrawer, etc.)
        window.CHARACTER_SPRITE_MANAGER = this.CHARACTER_SPRITE_MANAGER;
        window.EQUIPMENTS_SPRITE_MANAGER = this.EQUIPMENTS_SPRITE_MANAGER;
        
        // Initialize PixiStage (will be initialized in start method)
        const GAME_SCREEN_WIDTH = options.screenWidth || 1280;
        const GAME_SCREEN_HEIGHT = options.screenHeight || 720;
        this.stage = new PixiStage({
            width: GAME_SCREEN_WIDTH,
            height: GAME_SCREEN_HEIGHT,
            backgroundColor: options.backgroundColor || 0x111b2b,
            shadowAlpha: options.shadowAlpha || 0.35
        });
        
        // Initialize game object systems (these don't depend on map dimensions)
        this.movementSystem = new GameObjectMovementSystem({
            gridWidth: GRID_SIZE,
            gridHeight: GRID_SIZE
        });
        this.animationSystem = new GameObjectAnimationSystem();
        
        // Initialize predicted states map
        this.predictedStates = new Map();
        
        // DynamicLayer will be created after stage.initialize() in start method
        this.dynamicLayer = null;
        
        // Player character entity ID
        this.playerCharacterEntityId = null;
        
        // Store options for later use
        this.options = options;
        
        // Flag to track if start has been called
        this._started = false;
        
        // FPS tracking
        this.currentFps = 0;
        this.currentFrameMs = 0;
        this._fpsAccumulator = 0;
        this._fpsFrames = 0;
        
        // Automatically connect to WebSocket server as the last step
        this.connect();
    }
    /**
     * Load map using GameMap.js system
     * @private
     */
    async _loadMapData() {
        // GameMap instance will be created in start() after stage is initialized
        if (!this.map) {
            throw new Error('GameMap instance not initialized. Call start() first.');
        }
        
        // Load map using GameMap.js
        const mapInfo = await this.map.loadMap(this.mapName);
        
        // Get grid dimensions from map info
        this.GRID_NUM_X = mapInfo.width;
        this.GRID_NUM_Y = mapInfo.height;
        this.mapData = this.map.currentMap; // Store reference for compatibility
    }
    
    /**
     * Render map once immediately after loading
     * @private
     */
    async _renderMapOnce() {
        if (!this.map || !this.map.currentMap || !this.camera) {
            return;
        }
        
        const cameraWorldX = this.camera.viewPixelRect.x1;
        const cameraWorldY = this.camera.viewPixelRect.y1;
        this.map.setCamera(cameraWorldX, cameraWorldY);
        
        const screen = this.stage.app.screen;
        
        // Clear tileContainer before initial render
        if (this.stage.tileContainer) {
            this.stage.tileContainer.removeChildren();
        }
        
        // Render map directly to PixiJS tileContainer
        // Sprite.draw() will automatically add sprites to the container
        await this.map.render({
            showGround: true,
            showObjects: true,
            showGrid: false,
            width: screen.width,
            height: screen.height
        });
    }
    
    /**
     * Initialize camera and manager with correct map dimensions
     * @private
     */
    _initializeCameraAndManager() {
        const GRID_SIZE = this.GRID_SIZE;
        const CAMERA_VIEWPORT_WIDTH = this.options.cameraViewportWidth || (GRID_SIZE * 40);
        const CAMERA_VIEWPORT_HEIGHT = this.options.cameraViewportHeight || (GRID_SIZE * 22);
        
        // Initialize camera with correct map dimensions
        this.camera = new Camera(
            CAMERA_VIEWPORT_WIDTH,
            CAMERA_VIEWPORT_HEIGHT,
            {
                x: this.selectedCharacter.x || 0,
                y: this.selectedCharacter.y || 0,
                gridWidth: GRID_SIZE,
                gridHeight: GRID_SIZE,
                gridNumX: this.GRID_NUM_X,
                gridNumY: this.GRID_NUM_Y
            }
        );
        
        // Initialize GameVisibleObjectManager with correct map dimensions
        this.manager = new GameVisibleObjectManager(this.camera, {
            gridWidth: GRID_SIZE,
            gridHeight: GRID_SIZE,
            horizontalGrids: this.GRID_NUM_X,
            speedTiltMult: 1.414
        });
    }
    
    /**
     * Connect to WebSocket server.
     */
    connect() {
        const wsUrl = this._getWebSocketUrl();
        this.eventHandler = new EventHandler(wsUrl);
        this.eventHandler.onHello = this.onConnected.bind(this);
        this.eventHandler.onPlayerCharacterEntityId = (entityId) => {
            this.playerCharacterEntityId = entityId;
            // Try to bind camera immediately, and also set up retry mechanism
            this._updateCameraBinding();
            // Retry binding after a short delay in case entity hasn't been created yet
            setTimeout(() => {
                this._updateCameraBinding();
            }, 500);
        };
    }

    /**
     * Start the game screen initialization.
     * Called from onConnected as the last step.
     */
    async start() {
        if (this._started) {
            return; // Already started
        }
        this._started = true;
        
        // Step 1: Initialize stage first (must be done before creating Map instance)
        await this.stage.initialize(this.mountElement);
        if (this.stage.tileContainer) {
            this.stage.tileContainer.sortableChildren = false;
        }
        
        // Step 2: Create GameMap instance
        // GameMap will render directly to PixiJS tileContainer
        if (typeof window === 'undefined' || !window.GameMap) {
            throw new Error('GameMap class not found. Make sure src/entities/Map.js and src/core/GameMap.js are loaded before GameScreen.js');
        }
        
        // Create GameMap with tileContainer - it will render directly to PixiJS
        // We pass tileContainer as the "canvas" - GameMap will detect it's a PixiJS container
        this.map = new window.GameMap(this.stage.tileContainer);
        // Set zoom to 1.0 (no zoom in GameScreen)
        this.map.zoom = 1.0;
        
        // Step 3: Load map data to get correct dimensions
        await this._loadMapData();
        
        // Step 4: Initialize camera and manager with correct map dimensions
        this._initializeCameraAndManager();
        
        // Step 4.5: Render map immediately after loading
        await this._renderMapOnce();
        
        // Step 5: Load sprite managers
        await this.CHARACTER_SPRITE_MANAGER.loadAll();
        await this.EQUIPMENTS_SPRITE_MANAGER.loadAll();
        
        // Step 6: Create DynamicLayer after stage is initialized
        this.dynamicLayer = new DynamicObjectsLayer(
            this.stage.app,
            this.stage.dynamicContainer,
            this.stage.shadowContainer,
            this.stage.shadowRenderTexture,
            this.camera
        );
        
        // Step 6: Start ticker loop
        if (this.stage && this.stage.app && this.stage.app.ticker) {
            this._startTickerLoop();
        }
    }

    onConnected(payload) {
        // Parse player data from payload
        this.playerId = payload.playerId || null;
        this.player = {
            id: this.playerId,
            ...payload
        };
        
        // Characters will be received via delta updates from server
        this.characters = [];
        
        // Send selectCharacter message after connection
        setTimeout(() => {
            if (this.eventHandler.socket && this.eventHandler.socket.readyState === WebSocket.OPEN) {
                const playerDataStr = sessionStorage.getItem('playerData');
                const playerData = playerDataStr ? JSON.parse(playerDataStr) : null;
                const username = playerData ? playerData.username : 'master';
                
                this.eventHandler.socket.send(JSON.stringify({
                    type: 'selectCharacter',
                    characterId: this.selectedCharacter.id,
                    username: username
                }));
            }
        }, 100);
        
        // Start game screen initialization as the last step
        this.start().catch((error) => {
            console.error('[GameScreen] Failed to start:', error);
        });
    }
    
    /**
     * Update camera binding to player's selected character
     * @private
     */
    _updateCameraBinding() {
        if (!this.playerCharacterEntityId) {
            return; // No player character entity ID set yet
        }
        
        if (!this.manager || !this.camera) {
            return; // Manager or camera not initialized yet
        }
        
        const characterObjects = this.manager.getCharacterObjects ? this.manager.getCharacterObjects() : [];
        
        let characterObj = null;
        for (let i = 0; i < characterObjects.length; i++) {
            const obj = characterObjects[i];
            if (obj && obj.id === this.playerCharacterEntityId) {
                characterObj = obj;
                break;
            }
        }
        
        if (!characterObj) {
            const normalizeInt = (v) => {
                const n = Number(v);
                if (!Number.isFinite(n)) return 0;
                return (n >>> 0);
            };
            const numericId = normalizeInt(this.playerCharacterEntityId);
            if (numericId >= 65536 && numericId <= 16065535) {
                const index = numericId - 65536;
                if (index >= 0 && index < characterObjects.length) {
                    const obj = characterObjects[index];
                    if (obj && obj.id === this.playerCharacterEntityId) {
                        characterObj = obj;
                    }
                }
            }
        }
        
        if (characterObj) {
            this.camera.setBoundEntity(characterObj);
            // Force immediate camera update
            if (this.camera.update) {
                this.camera.update();
            }
        }
    }
    
    /**
     * Start the ticker loop for game updates
     * @private
     */
    _startTickerLoop() {
        if (!this.stage || !this.stage.app || !this.stage.app.ticker) {
            console.error('[GameScreen] Cannot start ticker loop: stage.app.ticker not available');
            return;
        }
        
        const begins = this.dynamicLayer && this.dynamicLayer.begin ? 
            [this.dynamicLayer.begin.bind(this.dynamicLayer)] : [];
        const ends = this.dynamicLayer && this.dynamicLayer.end ? 
            [this.dynamicLayer.end.bind(this.dynamicLayer)] : [];
        const hooks = [
            (obj, frameTime) => {
                if (obj && this.movementSystem) {
                    this.movementSystem.updateCharacterMovement(obj, frameTime);
                }
            },
            (obj, frameTime) => {
                if (obj && this.animationSystem) {
                    this.animationSystem.updateCharacterAnimation(obj, frameTime);
                }
            },
            (obj) => {
                if (obj && this.dynamicLayer) {
                    this.dynamicLayer.render(obj);
                }
            }
        ];
        
        this.stage.app.ticker.add(async (ticker) => {
            const deltaTime = ticker.deltaMS || 16.6667;
            
            // Update FPS tracking
            this.currentFrameMs = deltaTime;
            this._fpsAccumulator += deltaTime;
            this._fpsFrames += 1;
            
            // Calculate FPS every second
            if (this._fpsAccumulator >= 1000) {
                this.currentFps = Math.round((this._fpsFrames * 1000) / this._fpsAccumulator);
                this._fpsAccumulator = 0;
                this._fpsFrames = 0;
            }
            
            // Update camera (follows bound entity)
            this.camera.update();
            
            // tileContainer position should stay at (0, 0)
            // Map sprites are positioned by WorldMap.render() based on camera, so no need to move container
            if (this.stage && this.stage.tileContainer) {
                this.stage.tileContainer.x = 0;
                this.stage.tileContainer.y = 0;
            }
            
            // Render map FIRST before all other renderings
            // Only render if camera position changed significantly (optimization)
            if (this.map && this.camera && this.map.currentMap && !this._mapRendering) {
                const cameraWorldX = this.camera.viewPixelRect.x1;
                const cameraWorldY = this.camera.viewPixelRect.y1;
                
                // Check if camera position changed significantly (more than 1 pixel)
                const cameraChanged = !this._lastCameraX || !this._lastCameraY || 
                                     Math.abs(this._lastCameraX - cameraWorldX) > 1 || 
                                     Math.abs(this._lastCameraY - cameraWorldY) > 1;
                
                if (cameraChanged) {
                    this._lastCameraX = cameraWorldX;
                    this._lastCameraY = cameraWorldY;
                    this.map.setCamera(cameraWorldX, cameraWorldY);
                    
                    this._mapRendering = true;
                    
                    const screen = this.stage.app.screen;
                    
                    try {
                        // Clear tileContainer before rendering new map frame
                        // This prevents accumulation of sprites from previous frames
                        if (this.stage.tileContainer) {
                            this.stage.tileContainer.removeChildren();
                        }
                        
                        // Render map directly to PixiJS tileContainer
                        // Sprite.draw() will automatically add sprites to the container
                        // Use await to ensure rendering completes before continuing
                        await this.map.render({
                            showGround: true,
                            showObjects: true,
                            showGrid: false,
                            width: screen.width,
                            height: screen.height
                        });
                    } catch (error) {
                        console.error('[GameScreen] Map render error:', error);
                        console.error('[GameScreen] Error stack:', error.stack);
                    } finally {
                        this._mapRendering = false;
                    }
                }
            }
            
            // Process pending deltas from event handler
            if (this.eventHandler && this.eventHandler.drain) {
                const pending = this.eventHandler.drain();
                if (pending.length > 0 && this.manager) {
                    // Debug: log insert events
                    const insertEvents = pending.filter(d => d.op && String(d.op).charAt(0) === 'i');
                    if (insertEvents.length > 0) {
                        console.log(`[GameScreen] Received ${insertEvents.length} insert events, total deltas: ${pending.length}`);
                    }
                    this.manager.onEvent(pending);
                    
                    // Check for player character insertion (fallback if server didn't send playerCharacterEntityId)
                    // This is a backup mechanism - server should send playerCharacterEntityId message
                    for (const delta of pending) {
                        const { id, op } = delta;
                        if (op && String(op).charAt(0) === 'i' && !this.playerCharacterEntityId) {
                            // selectedCharacter.x and y are grid coordinates (from database)
                            const selectedGridX = Math.floor(this.selectedCharacter.x || 0);
                            const selectedGridY = Math.floor(this.selectedCharacter.y || 0);
                            const state = this.predictedStates.get(id);
                            if (state && Math.abs(state.gridX - selectedGridX) <= 1 && Math.abs(state.gridY - selectedGridY) <= 1) {
                                this.playerCharacterEntityId = id;
                                this._updateCameraBinding();
                            }
                        }
                    }
                    
                    // If we already have playerCharacterEntityId, try to bind camera when new entities are inserted
                    if (this.playerCharacterEntityId) {
                        for (const delta of pending) {
                            const { id, op } = delta;
                            if (op && String(op).charAt(0) === 'i' && id === this.playerCharacterEntityId) {
                                setTimeout(() => {
                                    this._updateCameraBinding();
                                }, 100);
                            }
                        }
                    }
                }
            }
            
            // Update manager (handles rendering)
            if (this.manager) {
                this.manager.onUpdate(deltaTime, begins, hooks, ends);
            }
            
            // Update camera binding continuously
            if (this.playerCharacterEntityId) {
                this._updateCameraBinding();
            }
        });
    }

    _getWebSocketUrl() {
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const hostname = window.location.hostname;
        const port = 8090; // BarrackServer WebSocket port
        return `${protocol}//${hostname}:${port}`;
    }
}