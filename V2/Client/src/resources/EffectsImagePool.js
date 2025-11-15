/**
 * EffectsImagePool.js
 * Loads and manages effect sprite textures
 * 
 * Architecture:
 * - Loads all effect PAK files at startup
 * - Creates PixiJS spritesheets for efficient rendering
 * - Maps sprite indices to textures
 */

class EffectsImagePool {
    constructor() {
        this.sprites = new Map();  // spriteIndex -> Sprite instance
        this.spritesheets = new Map();  // pakName -> PIXI.Spritesheet
        this.loaded = false;
    }
    
    /**
     * Load all effect PAK files
     */
    async loadAll() {
        const pakLoading = getEffectPakLoading();
        
        for (const config of pakLoading) {
            try {
                await this.loadPak(config.pak, config.start, config.count, config.alpha);
            } catch (error) {
                console.error(`Failed to load ${config.pak}.pak:`, error);
            }
        }
        
        this.loaded = true;
    }
    
    /**
     * Load a single effect PAK file
     */
    async loadPak(pakName, startIndex, count, useAlpha) {
        const pakPath = `resources/SPRITES/${pakName}.pak`;
        
        // Load PAK file
        const pak = await window.PAK_LOADER.loadPakFile(pakPath);
        
        if (!pak || !pak.directory) {
            throw new Error(`Failed to load ${pakName}.pak`);
        }
        
        // Limit count to available images in PAK
        const actualCount = Math.min(count, pak.totalImages);
        
        const sprites = [];
        
        // Load each sprite from PAK
        for (let i = 0; i < actualCount; i++) {
            try {
                // Check if this PAK index is valid
                if (i >= pak.directory.length || 
                    !pak.directory[i] || 
                    pak.directory[i].blockStart === 0) {
                    sprites.push(null);
                    continue;
                }
                
                // Load image data
                const imageData = await pak.loadImage(i);
                const sprite = new Sprite(imageData, pakName);
                
                // Apply alpha channel if needed
                if (useAlpha && sprite.applyAlpha) {
                    sprite.applyAlpha();
                }
                
                // Wait for sprite's processOriginal() to complete (async)
                // This ensures pixiFrameTextures are ready for rendering
                await sprite.processOriginal();
                
                const globalIndex = startIndex + i;
                this.sprites.set(globalIndex, sprite);
                sprites.push(sprite);
                
            } catch (error) {
                console.warn(`⚠️ Failed to load ${pakName}[${i}]:`, error.message);
                sprites.push(null);
            }
        }
        
        // Create PixiJS spritesheet for this PAK
        await this.createSpritesheet(pakName, sprites, startIndex, actualCount);
    }
    
    /**
     * Create PixiJS spritesheet from sprites
     */
    async createSpritesheet(pakName, sprites, startIndex, count) {
        if (typeof PIXI === 'undefined') {
            return;  // PixiJS not available
        }
        
        // Calculate total texture size (arrange sprites in a grid)
        const cols = Math.ceil(Math.sqrt(count));
        const rows = Math.ceil(count / cols);
        
        let maxWidth = 0;
        let maxHeight = 0;
        
        for (let i = 0; i < count; i++) {
            const sprite = sprites[i];
            if (sprite && sprite.width > maxWidth) maxWidth = sprite.width;
            if (sprite && sprite.height > maxHeight) maxHeight = sprite.height;
        }
        
        const cellWidth = maxWidth;
        const cellHeight = maxHeight;
        const textureWidth = cols * cellWidth;
        const textureHeight = rows * cellHeight;
        
        // Create base texture
        const canvas = document.createElement('canvas');
        canvas.width = textureWidth;
        canvas.height = textureHeight;
        const ctx = canvas.getContext('2d');
        
        // Build frames object for spritesheet
        const frames = {};
        
        for (let i = 0; i < count; i++) {
            const sprite = sprites[i];
            if (!sprite) continue;
            
            const globalIndex = startIndex + i;
            const col = i % cols;
            const row = Math.floor(i / cols);
            const x = col * cellWidth;
            const y = row * cellHeight;
            
            // Draw sprite imageData directly to canvas
            if (sprite.imageData) {
                ctx.putImageData(sprite.imageData, x, y);
            }
            
            // Add frame definition
            frames[`effect_${globalIndex}`] = {
                frame: { x, y, w: sprite.width, h: sprite.height },
                sourceSize: { w: sprite.width, h: sprite.height },
                spriteSourceSize: { x: 0, y: 0, w: sprite.width, h: sprite.height }
            };
        }
        
        // Create PixiJS texture from canvas
        const texture = PIXI.Texture.from(canvas);
        
        // Create spritesheet
        const spritesheet = new PIXI.Spritesheet(texture, {
            frames,
            meta: {
                scale: '1'
            }
        });
        
        // Parse spritesheet
        await spritesheet.parse();
        
        this.spritesheets.set(pakName, spritesheet);
    }
    
    /**
     * Get sprite by global index
     */
    getSprite(index) {
        return this.sprites.get(index) || null;
    }
    
    /**
     * Get PixiJS texture by global index
     * @param {number} index - Sprite index
     * @returns {PIXI.Texture|null} - PixiJS texture or null if not found
     */
    getTexture(index) {
        if (typeof PIXI === 'undefined') {
            return null;
        }
        
        // Find which spritesheet contains this index
        for (const [pakName, spritesheet] of this.spritesheets) {
            const frameName = `effect_${index}`;
            const texture = spritesheet.textures[frameName];
            if (texture) {
                return texture;
            }
        }
        
        return null;
    }
    
    /**
     * Get all textures for a range of indices
     * @param {number} startIndex - Starting sprite index
     * @param {number} count - Number of textures to get
     */
    getTextureRange(startIndex, count) {
        const textures = [];
        for (let i = 0; i < count; i++) {
            const texture = this.getTexture(startIndex + i);
            if (texture) {
                textures.push(texture);
            }
        }
        return textures;
    }
    
    /**
     * Check if all sprites are loaded
     */
    isLoaded() {
        return this.loaded;
    }
}

// Create global sprite manager
if (typeof window !== 'undefined' && !window.EFFECTS_SPRITE_MANAGER) {
    window.EFFECTS_SPRITE_MANAGER = new EffectsImagePool();
}

