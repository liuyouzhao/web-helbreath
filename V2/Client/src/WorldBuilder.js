/**
 * World Builder for Helbreath Web Client
 * Loads and builds the game world from resources
 * Uses SpriteMapping for proper sprite ID to PAK file conversion
 */

class WorldBuilder {
    constructor(resourceManager) {
        this.resourceManager = resourceManager;
        this.amdLoader = new AMDLoader();
        this.currentMap = null;
        
        // PAK file caches
        this.tilePakFiles = new Map();     // PAK name -> PakFile instance
        this.objectPakFiles = new Map();   // PAK name -> PakFile instance
        
        // Sprite caches (sprite ID -> Sprite instance)
        this.tileSprites = new Map();
        this.objectSprites = new Map();
        this.characterSprites = new Map();
        
        // Failed sprite tracking
        this.failedTileSprites = new Set();
        this.failedObjectSprites = new Set();
        this.failedCharacterSprites = new Set();
        
        // Character PAK files
        this.characterPakFiles = new Map();
        
        // Entities to render
        this.characters = []; // Array of Character instances
    }
    
    /**
     * Load essential resources for the world
     */
    async loadEssentialResources() {
        HBUtils.log('Loading essential game resources...');
        
        try {
            // Load tile sprite PAK files
            HBUtils.log('Loading tile sprites...');
            await this.loadTileSprites();
            
            HBUtils.log('Essential resources loaded successfully');
            return true;
            
        } catch (error) {
            HBUtils.log(`Failed to load essential resources: ${error.message}`, 'error');
            return false;
        }
    }
    
    /**
     * Load all required sprite PAK files using SpriteMapping
     */
    async loadTileSprites() {
        // Get tile PAK names from geometry mapping
        const tilePakNames = GEOMETRY_MAPPING.getTilePakNames();
        
        HBUtils.log(`Loading ${tilePakNames.length} tile PAK files...`);
        
        for (const pakName of tilePakNames) {
            try {
                const pakPath = `resources/SPRITES/${pakName}`;
                const pak = await this.resourceManager.pakLoader.loadPakFile(pakPath);
                this.tilePakFiles.set(pakName, pak);
                HBUtils.log(`✅ ${pakName}: ${pak.totalImages} sprites`);
            } catch (error) {
                HBUtils.log(`⚠️ Could not load ${pakName}`, 'warn');
            }
        }
        
        // Get object PAK names from geometry mapping
        const objectPakNames = GEOMETRY_MAPPING.getObjectPakNames();
        
        HBUtils.log(`Loading ${objectPakNames.length} object PAK files...`);
        
        for (const pakName of objectPakNames) {
            try {
                const pakPath = `resources/SPRITES/${pakName}`;
                const pak = await this.resourceManager.pakLoader.loadPakFile(pakPath);
                this.objectPakFiles.set(pakName, pak);
                HBUtils.log(`✅ ${pakName}: ${pak.totalImages} sprites`);
            } catch (error) {
                HBUtils.log(`⚠️ Could not load ${pakName}`, 'warn');
            }
        }
        
        // Load character PAK files
        const characterPakNames = CHARACTER_PAK_MAPPING.getAllPakNames();
        
        HBUtils.log(`Loading ${characterPakNames.length} character PAK files...`);
        
        for (const pakName of characterPakNames) {
            try {
                const pakPath = `resources/SPRITES/${pakName}`;
                const pak = await this.resourceManager.pakLoader.loadPakFile(pakPath);
                this.characterPakFiles.set(pakName, pak);
                HBUtils.log(`✅ ${pakName}: ${pak.totalImages} sprites`);
            } catch (error) {
                HBUtils.log(`⚠️ Could not load ${pakName}`, 'warn');
            }
        }
        
        HBUtils.log(`Total PAK files loaded: ${this.tilePakFiles.size} tiles + ${this.objectPakFiles.size} objects + ${this.characterPakFiles.size} characters`);
    }
    
    /**
     * Load a map from AMD file
     * @param {string} mapName - Map name (e.g., 'ARESDEN')
     */
    async loadMap(mapName) {
        HBUtils.log(`Loading map: ${mapName}`);
        
        try {
            // Load AMD file (case-insensitive)
            const amdPath = `resources/MAPDATA/${mapName}.AMD`;
            this.currentMap = await this.amdLoader.loadAMDFile(amdPath);
            
            HBUtils.log(`Map loaded: ${this.currentMap.name} (${this.currentMap.width}x${this.currentMap.height})`);
            
            // Load tile sprites for this map
            await this.loadMapTileSprites();
            
            return this.currentMap;
            
        } catch (error) {
            HBUtils.log(`Failed to load map ${mapName}: ${error.message}`, 'error');
            throw error;
        }
    }
    
    /**
     * Load sprites for map tiles (no-op, sprites loaded on demand)
     */
    async loadMapTileSprites() {
        // Sprites are now loaded on-demand during rendering
        // This prevents loading hundreds of sprites upfront
        HBUtils.log('Map sprites will be loaded on-demand during rendering');
    }
    
    /**
     * Get a tile sprite from PAK files using SpriteMapping
     * @param {number} spriteId - Game sprite ID
     * @returns {Promise<Sprite>} - Sprite instance or null if failed
     */
    async getTileSprite(spriteId) {
        // Check cache first
        if (this.tileSprites.has(spriteId)) {
            return this.tileSprites.get(spriteId);
        }
        
        // Check if we already know it failed
        if (this.failedTileSprites.has(spriteId)) {
            return null;
        }
        
        // Use GEOMETRY_MAPPING to find the correct PAK file
        const pakInfo = GEOMETRY_MAPPING.getTilePakInfo(spriteId);
        if (!pakInfo) {
            this.failedTileSprites.add(spriteId);
            return null;
        }
        
        // Get the PAK file
        const pak = this.tilePakFiles.get(pakInfo.pakName);
        if (!pak) {
            this.failedTileSprites.add(spriteId);
            return null;
        }
        
        try {
            const imageData = await pak.loadImage(pakInfo.pakIndex);
            const sprite = new Sprite(imageData, `tile-${spriteId}`);
            
            // Cache for next time
            this.tileSprites.set(spriteId, sprite);
            
            return sprite;
        } catch (error) {
            this.failedTileSprites.add(spriteId);
            return null;
        }
    }
    
    /**
     * Get an object sprite from PAK files using SpriteMapping
     * @param {number} spriteId - Game sprite ID
     * @returns {Promise<Sprite>} - Sprite instance or null if failed
     */
    async getObjectSprite(spriteId) {
        // Check cache first
        if (this.objectSprites.has(spriteId)) {
            return this.objectSprites.get(spriteId);
        }
        
        // Check if we already know it failed
        if (this.failedObjectSprites.has(spriteId)) {
            return null;
        }
        
        // Use GEOMETRY_MAPPING to find the correct PAK file
        const pakInfo = GEOMETRY_MAPPING.getObjectPakInfo(spriteId);
        if (!pakInfo) {
            // Fallback: try as tile sprite (some maps use tile IDs as objects)
            if (spriteId <= 31) {
                return await this.getTileSprite(spriteId);
            }
            this.failedObjectSprites.add(spriteId);
            return null;
        }
        
        // Get the PAK file
        const pak = this.objectPakFiles.get(pakInfo.pakName);
        if (!pak) {
            this.failedObjectSprites.add(spriteId);
            return null;
        }
        
        try {
            const imageData = await pak.loadImage(pakInfo.pakIndex);
            const sprite = new Sprite(imageData, `object-${spriteId}`);
            
            // Cache for next time
            this.objectSprites.set(spriteId, sprite);
            
            return sprite;
        } catch (error) {
            this.failedObjectSprites.add(spriteId);
            return null;
        }
    }
    
    /**
     * Render the current map with tiles and objects
     * @param {Renderer} renderer 
     * @param {number} cameraX 
     * @param {number} cameraY 
     */
    async renderMap(renderer, cameraX, cameraY) {
        if (!this.currentMap) {
            console.warn('renderMap: No current map loaded');
            return;
        }
        
        const tileSize = 32; // Standard tile size in Helbreath
        
        // Calculate visible tile range
        const startX = Math.floor(cameraX / tileSize);
        const startY = Math.floor(cameraY / tileSize);
        const endX = Math.min(startX + Math.ceil(renderer.canvas.width / tileSize) + 1, this.currentMap.width);
        const endY = Math.min(startY + Math.ceil(renderer.canvas.height / tileSize) + 1, this.currentMap.height);
        
        // Debug log first render
        if (!this._hasRendered) {
            console.log(`🗺️ Rendering map: ${this.currentMap.name}`);
            console.log(`Tile range: (${startX},${startY}) to (${endX},${endY})`);
            console.log(`Map size: ${this.currentMap.width}x${this.currentMap.height}`);
            console.log(`Camera: (${cameraX}, ${cameraY})`);
            this._hasRendered = true;
        }
        
        // Draw tiles and objects
        for (let y = Math.max(0, startY); y < endY; y++) {
            for (let x = Math.max(0, startX); x < endX; x++) {
                const tile = this.currentMap.tiles[y][x];
                if (!tile) continue;
                
                const worldX = x * tileSize;
                const worldY = y * tileSize;
                
                // Get screen position
                const screenX = worldX - cameraX;
                const screenY = worldY - cameraY;
                
                // Draw ground tile
                let tileDrawn = false;
                if (tile.tileSprite >= 0) {
                    const sprite = await this.getTileSprite(tile.tileSprite);
                    if (sprite && sprite.totalFrames > 0) {
                        const frame = Math.min(tile.tileSpriteFrame, sprite.totalFrames - 1);
                        try {
                            if (sprite.draw(renderer.ctx, screenX, screenY, frame)) {
                                tileDrawn = true;
                            }
                        } catch (error) {
                            // Silent fail, use placeholder
                        }
                    }
                }
                
                // Fallback to placeholder if sprite not available
                if (!tileDrawn) {
                    this.drawTilePlaceholder(renderer.ctx, screenX, screenY, tileSize, tile);
                }
                
                // Draw object sprite (buildings, trees, etc.) on top of tile
                if (tile.objectSprite > 0) {
                    const objSprite = await this.getObjectSprite(tile.objectSprite);
                    if (objSprite && objSprite.totalFrames > 0) {
                        const frame = Math.min(tile.objectSpriteFrame, objSprite.totalFrames - 1);
                        try {
                            objSprite.draw(renderer.ctx, screenX, screenY, frame);
                        } catch (error) {
                            // Silent fail
                        }
                    }
                }
            }
        }
        
        // Render characters on top of map
        await this.renderCharacters(renderer, cameraX, cameraY);
    }
    
    /**
     * Get a character sprite from PAK files using SpriteMapping
     * @param {number} spriteId - Game sprite ID
     * @returns {Promise<Sprite>} - Sprite instance or null if failed
     */
    async getCharacterSprite(spriteId) {
        // Check cache first
        if (this.characterSprites.has(spriteId)) {
            return this.characterSprites.get(spriteId);
        }
        
        // Check if we already know it failed
        if (this.failedCharacterSprites.has(spriteId)) {
            return null;
        }
        
        // Use CHARACTER_PAK_MAPPING to find the correct PAK file
        const pakInfo = CHARACTER_PAK_MAPPING.getBodyPakInfo(spriteId);
        if (!pakInfo) {
            this.failedCharacterSprites.add(spriteId);
            return null;
        }
        
        // Get the PAK file
        const pak = this.characterPakFiles.get(pakInfo.pakName);
        if (!pak) {
            this.failedCharacterSprites.add(spriteId);
            return null;
        }
        
        try {
            const imageData = await pak.loadImage(pakInfo.pakIndex);
            const sprite = new Sprite(imageData, `character-${spriteId}`);
            
            // Cache for next time
            this.characterSprites.set(spriteId, sprite);
            
            return sprite;
        } catch (error) {
            this.failedCharacterSprites.add(spriteId);
            return null;
        }
    }
    
    /**
     * Render all characters on the map
     * @param {Renderer} renderer 
     * @param {number} cameraX 
     * @param {number} cameraY 
     */
    async renderCharacters(renderer, cameraX, cameraY) {
        for (const character of this.characters) {
            // Calculate screen position
            const screenX = character.x - cameraX;
            const screenY = character.y - cameraY;
            
            // Only render if on screen
            if (screenX > -100 && screenX < renderer.canvas.width + 100 &&
                screenY > -100 && screenY < renderer.canvas.height + 100) {
                
                // Get character sprite from sprite manager
                const animation = CHARACTER_SYNCHRONIZER.getAnimation(character);
                const sprite = CHARACTER_SPRITE_MANAGER.getBodySprite(
                    character.gender,
                    character.skin,
                    animation.currentPose,
                    character.direction
                );
                
                if (sprite) {
                    const frameNum = animation.getAnimationFrame();
                    if (frameNum < sprite.totalFrames) {
                        sprite.draw(renderer.ctx, screenX, screenY, frameNum);
                    }
                    
                    // Get character renderer
                    const charRenderer = CHARACTER_SYNCHRONIZER.getRenderer(character);
                    
                    // Draw name tag
                    charRenderer.drawNameTag(renderer.ctx, character, screenX, screenY);
                    
                    // Draw HP bar if damaged
                    if (character.hp < character.maxHp) {
                        charRenderer.drawHPBar(renderer.ctx, character, screenX, screenY - 40);
                    }
                } else {
                    // Draw placeholder
                    const charRenderer = CHARACTER_SYNCHRONIZER.getRenderer(character);
                    charRenderer.drawPlaceholder(renderer.ctx, character, screenX, screenY);
                }
            }
        }
    }
    
    /**
     * Add a character to the world
     * @param {Character} character 
     */
    addCharacter(character) {
        this.characters.push(character);
    }
    
    /**
     * Remove a character from the world
     * @param {number} id - Character ID
     */
    removeCharacter(id) {
        this.characters = this.characters.filter(c => c.id !== id);
    }
    
    /**
     * Update all characters
     * @param {number} deltaTime 
     */
    updateCharacters(deltaTime) {
        for (const character of this.characters) {
            character.update(deltaTime);
        }
    }
    
    /**
     * Draw a placeholder for a tile
     * @param {CanvasRenderingContext2D} ctx 
     * @param {number} x 
     * @param {number} y 
     * @param {number} size 
     * @param {Object} tile 
     */
    drawTilePlaceholder(ctx, x, y, size, tile) {
        // Different colors based on tile properties
        let color;
        
        if (!tile.isMoveAllowed) {
            color = '#333333'; // Blocked tiles - dark gray
        } else if (tile.isTeleport) {
            color = '#0066ff'; // Teleport tiles - blue
        } else {
            // Walkable tiles - green shades based on tile sprite ID
            const greenValue = 40 + (tile.tileSprite % 3) * 20;
            color = `rgb(20, ${greenValue}, 20)`;
        }
        
        ctx.fillStyle = color;
        ctx.fillRect(x, y, size, size);
        
        // Draw grid
        ctx.strokeStyle = 'rgba(0, 100, 0, 0.3)';
        ctx.lineWidth = 1;
        ctx.strokeRect(x, y, size, size);
        
        // Draw objects if present
        if (tile.objectSprite > 0) {
            ctx.fillStyle = '#ffaa00';
            ctx.fillRect(x + 8, y + 8, 16, 16);
        }
    }
    
    /**
     * Get map info
     */
    getMapInfo() {
        if (!this.currentMap) return null;
        
        return {
            name: this.currentMap.name,
            width: this.currentMap.width,
            height: this.currentMap.height,
            music: this.currentMap.music
        };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = WorldBuilder;
}

