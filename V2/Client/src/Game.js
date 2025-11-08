/**
 * Main Game Controller for Helbreath Web Client
 * Ported from Game.cpp
 */

class Game {
    constructor() {
        this.canvas = null;
        this.renderer = null;
        this.resourceManager = null;
        this.audioManager = null;
        this.inputManager = null;
        this.effectManager = null;
        this.worldBuilder = null;
        this.camera = {
            x: 0,
            y: 0,
            zoom: 1
        };
        const defaultGridWidth = 32;
        const defaultGridHeight = 32;
        const gridsHorizontal = Math.max(1, Math.floor(HB_CONSTANTS.SCREEN.WIDTH / defaultGridWidth));
        const gridsVertical = Math.max(1, Math.floor(HB_CONSTANTS.SCREEN.HEIGHT / defaultGridHeight));
        this.gameScreen = {
            width: gridsHorizontal * defaultGridWidth,
            height: gridsVertical * defaultGridHeight,
            gridWidth: defaultGridWidth,
            gridHeight: defaultGridHeight,
            gridsHorizontal,
            gridsVertical
        };
        
        // Game systems
        this.magicManager = null;
        this.skillManager = null;
        this.inventory = null;
        
        // Network
        this.socket = null;
        this.messageHandler = null;
        
        // Game state
        this.gameMode = HB_CONSTANTS.GAME_MODE.NULL;
        this.isRunning = false;
        this.isPaused = false;
        
        // Player character
        this.playerCharacter = null;
        this.playerX = 150 * 32; // Starting position (tile 150, 150)
        this.playerY = 150 * 32;
        
        // Map
        this.currentMap = null;
        this.currentMapName = 'ARESDEN'; // Default starting map
        
        // Time management
        this.lastFrameTime = 0;
        this.deltaTime = 0;
        this.gameTime = 0;
        
        // FPS
        this.showFPS = true;
        
        // Loading
        this.isLoading = false;
        this.loadingProgress = 0;
    }
    
    /**
     * Initialize the game
     * @param {HTMLCanvasElement} canvas 
     */
    async initialize(canvas) {
        HBUtils.log('Initializing Helbreath Web Client...');
        
        this.canvas = canvas;
        this.isLoading = true;
        
        try {
            // Initialize renderer
            this.renderer = new Renderer(canvas);
            HBUtils.log('Renderer initialized');
            
            // Initialize resource manager
            this.resourceManager = new ResourceManager();
            await this.resourceManager.initialize();
            HBUtils.log('Resource Manager initialized');
            
            // Initialize audio manager
            this.audioManager = new AudioManager();
            this.audioManager.initialize();
            HBUtils.log('Audio Manager initialized');
            
            // Initialize input manager
            this.inputManager = new InputManager(canvas);
            this.setupInputHandlers();
            HBUtils.log('Input Manager initialized');
            
            // Initialize effect manager
            this.effectManager = new EffectManager();
            HBUtils.log('Effect Manager initialized');
            
            // Initialize world builder
            this.worldBuilder = new WorldBuilder(this.resourceManager);
            HBUtils.log('World Builder initialized');
            
            // Initialize game systems
            this.magicManager = new MagicManager();
            try {
                await this.magicManager.loadMagicConfig('resources/CONTENTS/MAGICCFG.TXT');
                HBUtils.log('Magic Manager initialized with real config');
            } catch (error) {
                HBUtils.log('Loading default magic (config not found)', 'warn');
                await this.magicManager.loadDefaultMagic();
            }
            
            this.skillManager = new SkillManager();
            try {
                await this.skillManager.loadSkillConfig('resources/CONTENTS/SKILLCFG.TXT');
                HBUtils.log('Skill Manager initialized with real config');
            } catch (error) {
                HBUtils.log('Loading default skills (config not found)', 'warn');
                await this.skillManager.loadDefaultSkills();
            }
            
            this.inventory = new InventoryManager();
            HBUtils.log('Inventory Manager initialized');
            
            // Initialize network
            this.socket = new XSocket();
            this.messageHandler = new MessageHandler(this);
            this.setupNetworkHandlers();
            HBUtils.log('Network initialized');
            
            // Setup window resize handler
            window.addEventListener('resize', () => this.renderer.resize());
            
            // Change to main menu
            this.changeGameMode(HB_CONSTANTS.GAME_MODE.ON_MAINMENU);
            
            this.isLoading = false;
            HBUtils.log('Game initialized successfully!');
            
            return true;
            
        } catch (error) {
            HBUtils.log(`Game initialization failed: ${error.message}`, 'error');
            this.isLoading = false;
            return false;
        }
    }
    
    /**
     * Setup input event handlers
     */
    setupInputHandlers() {
        this.inputManager.onKeyDown = (key, code, event) => {
            this.onKeyDown(key, code, event);
        };
        
        this.inputManager.onKeyUp = (key, code, event) => {
            this.onKeyUp(key, code, event);
        };
        
        this.inputManager.onMouseDown = (x, y, button, event) => {
            this.onMouseDown(x, y, button, event);
        };
        
        this.inputManager.onMouseUp = (x, y, button, event) => {
            this.onMouseUp(x, y, button, event);
        };
        
        this.inputManager.onMouseMove = (x, y, event) => {
            this.onMouseMove(x, y, event);
        };
    }
    
    /**
     * Setup network event handlers
     */
    setupNetworkHandlers() {
        this.socket.onConnect = () => {
            HBUtils.log('Connected to server');
        };
        
        this.socket.onDisconnect = () => {
            HBUtils.log('Disconnected from server');
            this.changeGameMode(HB_CONSTANTS.GAME_MODE.ON_CONNECTION_LOST);
        };
        
        this.socket.onMessage = (message) => {
            this.messageHandler.handleMessage(message);
        };
        
        this.socket.onError = (error) => {
            HBUtils.log(`Network error: ${error}`, 'error');
        };
    }
    
    /**
     * Start the game loop
     */
    start() {
        this.isRunning = true;
        this.lastFrameTime = HBUtils.getTime();
        this.gameLoop();
    }
    
    /**
     * Stop the game loop
     */
    stop() {
        this.isRunning = false;
    }
    
    /**
     * Main game loop
     */
    gameLoop() {
        if (!this.isRunning) return;
        
        const currentTime = HBUtils.getTime();
        this.deltaTime = currentTime - this.lastFrameTime;
        this.lastFrameTime = currentTime;
        this.gameTime += this.deltaTime;
        
        // Update
        this.update(this.deltaTime);
        
        // Render
        this.render();
        
        // Request next frame
        requestAnimationFrame(() => this.gameLoop());
    }
    
    /**
     * Update game state
     * @param {number} deltaTime 
     */
    update(deltaTime) {
        if (this.isPaused) return;
        
        // Update based on game mode
        switch (this.gameMode) {
            case HB_CONSTANTS.GAME_MODE.ON_MAINMENU:
                this.updateMainMenu(deltaTime);
                break;
                
            case HB_CONSTANTS.GAME_MODE.ON_MAINGAME:
                this.updateMainGame(deltaTime);
                break;
                
            case HB_CONSTANTS.GAME_MODE.ON_LOADING:
                this.updateLoading(deltaTime);
                break;
        }
        
        // Update input manager
        this.inputManager.update();
        
        // Update characters
        if (this.worldBuilder) {
            this.worldBuilder.updateCharacters(deltaTime);
        }
        
        // Update FPS
        this.renderer.updateFPS(this.lastFrameTime);
    }
    
    /**
     * Update main menu
     * @param {number} deltaTime 
     */
    updateMainMenu(deltaTime) {
        // Main menu logic
    }
    
    /**
     * Update main game
     * @param {number} deltaTime 
     */
    updateMainGame(deltaTime) {
        // Update effects
        this.effectManager.update(deltaTime);
        
        // Update player character
        if (this.playerCharacter) {
            // Update player logic
        }
        
        // Update camera to follow player
        if (this.playerCharacter) {
            const cameraX = this.playerCharacter.x - this.canvas.width / 2;
            const cameraY = this.playerCharacter.y - this.canvas.height / 2;
            this.renderer.setCamera(cameraX, cameraY);
            this.camera.x = cameraX;
            this.camera.y = cameraY;
            this.inputManager.updateWorldPosition(cameraX, cameraY);
        }
        
        // Process network messages
        if (this.socket) {
            this.socket.processMessages((msg) => {
                this.messageHandler.handleMessage(msg);
            });
        }
    }
    
    /**
     * Update loading screen
     * @param {number} deltaTime 
     */
    updateLoading(deltaTime) {
        this.loadingProgress = this.resourceManager.getProgress();
    }
    
    /**
     * Render game (async to support sprite loading)
     */
    async render() {
        this.renderer.beginFrame();
        
        // Render based on game mode
        switch (this.gameMode) {
            case HB_CONSTANTS.GAME_MODE.ON_MAINMENU:
                this.renderMainMenu();
                break;
                
            case HB_CONSTANTS.GAME_MODE.ON_MAINGAME:
                await this.renderMainGame();
                break;
                
            case HB_CONSTANTS.GAME_MODE.ON_LOADING:
                this.renderLoading();
                break;
        }
        
        // Draw FPS
        if (this.showFPS) {
            this.renderer.drawFPS();
        }
        
        this.renderer.endFrame();
    }
    
    /**
     * Render main menu
     */
    renderMainMenu() {
        // Draw background gradient
        const gradient = this.renderer.ctx.createLinearGradient(0, 0, 0, this.canvas.height);
        gradient.addColorStop(0, '#001a33');
        gradient.addColorStop(1, '#000000');
        this.renderer.ctx.fillStyle = gradient;
        this.renderer.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw decorative border
        this.renderer.drawRect(20, 20, this.canvas.width - 40, this.canvas.height - 40, '#00ff00', false);
        this.renderer.drawRect(22, 22, this.canvas.width - 44, this.canvas.height - 44, '#004400', false);
        
        // Title
        this.renderer.drawText('HELBREATH WEB CLIENT', 
            this.canvas.width / 2, this.canvas.height / 2 - 80, {
            color: '#00FFFF',
            size: 36,
            align: 'center',
            shadow: true
        });
        
        // Subtitle
        this.renderer.drawText('HTML5 Canvas Edition', 
            this.canvas.width / 2, this.canvas.height / 2 - 40, {
            color: '#00FF88',
            size: 18,
            align: 'center',
            shadow: true
        });
        
        // Version
        this.renderer.drawText('v1.0.0 - Core Framework Complete', 
            this.canvas.width / 2, this.canvas.height / 2 - 10, {
            color: '#888888',
            size: 12,
            align: 'center',
            shadow: true
        });
        
        // Instructions
        this.renderer.drawText('Press ENTER to start', 
            this.canvas.width / 2, this.canvas.height / 2 + 40, {
            color: '#FFFF00',
            size: 20,
            align: 'center',
            shadow: true
        });
        
        // Status indicators
        const statusY = this.canvas.height - 100;
        this.renderer.drawText('✓ Renderer: Operational', 50, statusY, {
            color: '#00FF00',
            size: 12,
            shadow: true
        });
        this.renderer.drawText('✓ Systems: Loaded', 50, statusY + 20, {
            color: '#00FF00',
            size: 12,
            shadow: true
        });
        this.renderer.drawText('✓ Input: Ready', 50, statusY + 40, {
            color: '#00FF00',
            size: 12,
            shadow: true
        });
    }
    
    /**
     * Render main game
     */
    async renderMainGame() {
        // Clear background
        this.renderer.ctx.fillStyle = '#000000';
        this.renderer.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Render the actual map using WorldBuilder
        if (this.worldBuilder && this.currentMap) {
            await this.worldBuilder.renderMap(this.renderer, this.renderer.camera.x, this.renderer.camera.y);
        } else {
            // Fallback if map not loaded
            const gradient = this.renderer.ctx.createRadialGradient(
                this.canvas.width / 2, this.canvas.height / 2, 0,
                this.canvas.width / 2, this.canvas.height / 2, this.canvas.width / 2
            );
            gradient.addColorStop(0, '#2a4a2a');
            gradient.addColorStop(1, '#0a1a0a');
            this.renderer.ctx.fillStyle = gradient;
            this.renderer.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        }
        
        // Draw effects
        this.effectManager.draw(this.renderer);
        
        // Draw player character placeholder
        if (this.playerCharacter) {
            const playerX = this.canvas.width / 2;
            const playerY = this.canvas.height / 2;
            
            // Shadow
            this.renderer.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
            this.renderer.ctx.beginPath();
            this.renderer.ctx.ellipse(playerX, playerY + 20, 15, 5, 0, 0, Math.PI * 2);
            this.renderer.ctx.fill();
            
            // Body (simple rectangle as placeholder)
            this.renderer.ctx.fillStyle = '#ff6600';
            this.renderer.ctx.fillRect(playerX - 10, playerY - 20, 20, 30);
            
            // Head
            this.renderer.ctx.fillStyle = '#ffcc99';
            this.renderer.ctx.beginPath();
            this.renderer.ctx.arc(playerX, playerY - 25, 10, 0, Math.PI * 2);
            this.renderer.ctx.fill();
            
            // Name
            this.renderer.drawText(this.playerCharacter.name, playerX, playerY - 45, {
                color: '#FFFFFF',
                size: 12,
                align: 'center',
                shadow: true
            });
            
            // Level
            this.renderer.drawText(`Lv.${this.playerCharacter.level}`, playerX, playerY - 32, {
                color: '#FFFF00',
                size: 10,
                align: 'center',
                shadow: true
            });
        }
        
        // Draw map info
        if (this.currentMap) {
            this.renderer.drawText(`Map: ${this.currentMap.name} (${this.currentMap.width}x${this.currentMap.height})`, 
                this.canvas.width / 2, 20, {
                color: '#00FFFF',
                size: 14,
                align: 'center',
                shadow: true
            });
            
            // Draw camera position
            this.renderer.drawText(`Camera: (${Math.floor(this.renderer.camera.x)}, ${Math.floor(this.renderer.camera.y)})`, 
                this.canvas.width / 2, 40, {
                color: '#AAAAAA',
                size: 10,
                align: 'center',
                shadow: true
            });
        }
        
        this.renderer.drawText('Arrow Keys: Move Camera | ESC: Menu', 
            this.canvas.width / 2, this.canvas.height - 20, {
            color: '#FFFF00',
            size: 12,
            align: 'center',
            shadow: true
        });
        
        // Draw UI
        this.drawUI();
    }
    
    /**
     * Render loading screen
     */
    renderLoading() {
        this.renderer.drawText('Loading...', 
            this.canvas.width / 2, this.canvas.height / 2 - 20, {
            color: '#FFFFFF',
            size: 24,
            align: 'center',
            shadow: true
        });
        
        // Draw progress bar
        const barWidth = 400;
        const barHeight = 30;
        const barX = (this.canvas.width - barWidth) / 2;
        const barY = this.canvas.height / 2 + 20;
        
        this.renderer.drawRect(barX, barY, barWidth, barHeight, '#333333', true);
        this.renderer.drawRect(barX, barY, 
            barWidth * (this.loadingProgress / 100), barHeight, '#00FF00', true);
        this.renderer.drawRect(barX, barY, barWidth, barHeight, '#FFFFFF', false);
        
        this.renderer.drawText(`${Math.floor(this.loadingProgress)}%`, 
            this.canvas.width / 2, barY + 10, {
            color: '#FFFFFF',
            size: 14,
            align: 'center'
        });
    }
    
    /**
     * Draw UI
     */
    drawUI() {
        if (!this.playerCharacter) return;
        
        const uiY = this.canvas.height - 100;
        
        // Draw HP bar
        this.drawBar(10, uiY, 200, 20, 
            this.playerCharacter.hp / this.playerCharacter.maxHP, 
            '#FF0000', 'HP');
        
        // Draw MP bar
        this.drawBar(10, uiY + 25, 200, 20, 
            this.playerCharacter.mp / this.playerCharacter.maxMP, 
            '#0000FF', 'MP');
        
        // Draw SP bar
        this.drawBar(10, uiY + 50, 200, 20, 
            this.playerCharacter.sp / this.playerCharacter.maxSP, 
            '#00FF00', 'SP');
        
        // Draw character name and level
        this.renderer.drawText(
            `${this.playerCharacter.name} Lv.${this.playerCharacter.level}`,
            10, uiY - 25, { color: '#FFFFFF', shadow: true }
        );
    }
    
    /**
     * Draw a resource bar
     * @param {number} x 
     * @param {number} y 
     * @param {number} width 
     * @param {number} height 
     * @param {number} percent 
     * @param {string} color 
     * @param {string} label 
     */
    drawBar(x, y, width, height, percent, color, label) {
        // Background
        this.renderer.drawRect(x, y, width, height, '#333333', true);
        
        // Fill
        this.renderer.drawRect(x, y, width * percent, height, color, true);
        
        // Border
        this.renderer.drawRect(x, y, width, height, '#FFFFFF', false);
        
        // Label
        this.renderer.drawText(label, x + 5, y + 5, {
            color: '#FFFFFF',
            size: 12,
            shadow: true
        });
    }
    
    /**
     * Change game mode
     * @param {number} mode 
     */
    changeGameMode(mode) {
        HBUtils.log(`Changing game mode: ${this.gameMode} -> ${mode}`);
        this.gameMode = mode;
        
        // Handle mode changes
        switch (mode) {
            case HB_CONSTANTS.GAME_MODE.ON_MAINMENU:
                this.onEnterMainMenu();
                break;
                
            case HB_CONSTANTS.GAME_MODE.ON_MAINGAME:
                this.onEnterMainGame();
                break;
        }
    }
    
    /**
     * Enter main menu
     */
    onEnterMainMenu() {
        // Resume audio context (required for some browsers)
        this.audioManager.resume();
    }
    
    /**
     * Enter main game
     */
    async onEnterMainGame() {
        HBUtils.log('Entering main game...');
        
        // Load essential resources
        await this.worldBuilder.loadEssentialResources();
        
        // Load the starting map
        try {
            this.currentMap = await this.worldBuilder.loadMap(this.currentMapName);
            HBUtils.log(`Loaded map: ${this.currentMap.name}`);
        } catch (error) {
            HBUtils.log(`Failed to load map, using placeholder: ${error.message}`, 'warn');
        }
        
        // Load a real character from server character files
        try {
            const characterLoader = new CharacterLoader();
            // Try to load Maggy character (high level character in Aresden)
            this.playerCharacter = await characterLoader.loadCharacter('data/characters/AscII77/Maggy.txt');
            
            HBUtils.log(`✅ Loaded character: ${this.playerCharacter.name} (Level ${this.playerCharacter.level})`);
            
            // Position from character file
            this.playerX = this.playerCharacter.x;
            this.playerY = this.playerCharacter.y;
            
            // Center camera on player
            this.renderer.camera.x = this.playerX - this.canvas.width / 2;
            this.renderer.camera.y = this.playerY - this.canvas.height / 2;
            
            // Add player to world
            this.worldBuilder.addCharacter(this.playerCharacter);
            
            HBUtils.log(`Character position: (${this.playerCharacter.x}, ${this.playerCharacter.y}) on map ${this.playerCharacter.mapName}`);
            
        } catch (error) {
            // Fallback to creating a default character
            HBUtils.log(`Could not load character file, creating default character: ${error.message}`, 'warn');
            
            this.playerCharacter = new Character(
                1,                    // ID
                'Player',            // Name
                'player',            // Type
                'male',              // Gender
                'white'              // Skin
            );
            
            // Position in center of map
            if (this.currentMap) {
                const centerX = (this.currentMap.width * 32) / 2;
                const centerY = (this.currentMap.height * 32) / 2;
                this.playerCharacter.setPosition(centerX, centerY);
                this.playerX = centerX;
                this.playerY = centerY;
                
                this.renderer.camera.x = centerX - this.canvas.width / 2;
                this.renderer.camera.y = centerY - this.canvas.height / 2;
            }
            
            this.worldBuilder.addCharacter(this.playerCharacter);
        }
        
        HBUtils.log(`✅ Entered main game with ${this.playerCharacter.gender} ${this.playerCharacter.skin} character`);
    }
    
    /**
     * Handle key down
     * @param {string} key 
     * @param {string} code 
     * @param {Event} event 
     */
    onKeyDown(key, code, event) {
        if (this.gameMode === HB_CONSTANTS.GAME_MODE.ON_MAINMENU) {
            if (key === 'Enter') {
                this.changeGameMode(HB_CONSTANTS.GAME_MODE.ON_MAINGAME);
            }
        }
        
        if (this.gameMode === HB_CONSTANTS.GAME_MODE.ON_MAINGAME) {
            // Handle game input
            if (key === 'Escape') {
                this.changeGameMode(HB_CONSTANTS.GAME_MODE.ON_MAINMENU);
            }
            
            // Camera controls
            const cameraSpeed = 10;
            if (key === 'ArrowLeft') {
                this.renderer.camera.x -= cameraSpeed;
            }
            if (key === 'ArrowRight') {
                this.renderer.camera.x += cameraSpeed;
            }
            if (key === 'ArrowUp') {
                this.renderer.camera.y -= cameraSpeed;
            }
            if (key === 'ArrowDown') {
                this.renderer.camera.y += cameraSpeed;
            }
            
            // Clamp camera to map bounds
            if (this.currentMap) {
                const maxX = this.currentMap.width * 32 - this.canvas.width;
                const maxY = this.currentMap.height * 32 - this.canvas.height;
                this.renderer.camera.x = Math.max(0, Math.min(maxX, this.renderer.camera.x));
                this.renderer.camera.y = Math.max(0, Math.min(maxY, this.renderer.camera.y));
            }
        }
    }
    
    /**
     * Handle key up
     * @param {string} key 
     * @param {string} code 
     * @param {Event} event 
     */
    onKeyUp(key, code, event) {
        // Handle key up events
    }
    
    /**
     * Handle mouse down
     * @param {number} x 
     * @param {number} y 
     * @param {number} button 
     * @param {Event} event 
     */
    onMouseDown(x, y, button, event) {
        // Handle mouse click
        HBUtils.log(`Mouse down at (${x}, ${y}) button ${button}`);
    }
    
    /**
     * Handle mouse up
     * @param {number} x 
     * @param {number} y 
     * @param {number} button 
     * @param {Event} event 
     */
    onMouseUp(x, y, button, event) {
        // Handle mouse release
    }
    
    /**
     * Handle mouse move
     * @param {number} x 
     * @param {number} y 
     * @param {Event} event 
     */
    onMouseMove(x, y, event) {
        // Handle mouse movement
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Game;
}

