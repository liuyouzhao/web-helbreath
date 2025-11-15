/**
 * FontImagePool.js
 * Loads and manages font sprite textures from interface2.pak
 * 
 * Architecture:
 * - Loads interface2.pak index:1 which contains all font characters
 * - Creates Sprite instance with all character frames
 * - Provides access to character frame textures
 */

class FontImagePool {
    constructor() {
        this.fontSprite = null;  // Single Sprite instance containing all font frames
        this.loaded = false;
    }
    
    /**
     * Load font sprite from interface2.pak
     */
    async loadAll() {
        if (this.loaded) return;
        
        try {
            const pakPath = 'resources/SPRITES/interface2.pak';
            
            // Load PAK file
            const pak = await window.PAK_LOADER.loadPakFile(pakPath);
            
            if (!pak || !pak.directory) {
                throw new Error('Failed to load interface2.pak');
            }
            
            // Load sprite at index 1 (contains all fonts)
            const spriteIndex = 1;
            
            if (spriteIndex >= pak.directory.length || 
                !pak.directory[spriteIndex] || 
                pak.directory[spriteIndex].blockStart === 0) {
                throw new Error(`Invalid sprite index ${spriteIndex} in interface2.pak`);
            }
            
            // Load image data
            const imageData = await pak.loadImage(spriteIndex);
            
            // Invert font colors (black -> white) so tint can work
            // Font textures are black, but tint won't work on black (black * color = black)
            // So we invert: black (0,0,0) -> white (255,255,255)
            const data = imageData.imageData.data;
            for (let i = 0; i < data.length; i += 4) {
                // Skip transparent pixels (alpha = 0)
                if (data[i + 3] > 0) {
                    // Invert RGB: new = 255 - old
                    data[i] = 255 - data[i];     // R
                    data[i + 1] = 255 - data[i + 1]; // G
                    data[i + 2] = 255 - data[i + 2]; // B
                    // Alpha stays the same
                }
            }
            
            this.fontSprite = new Sprite(imageData, 'font');
            
            // Process sprite to create PixiJS textures
            await this.fontSprite.processOriginal();
            
            this.loaded = true;
            const frameCount = this.fontSprite.brushes ? this.fontSprite.brushes.length : 0;
            const textureCount = this.fontSprite.pixiFrameTextures ? this.fontSprite.pixiFrameTextures.length : 0;
            console.log(`✅ Loaded font sprite from interface2.pak[${spriteIndex}]: ${frameCount} frames, ${textureCount} textures`);
            
        } catch (error) {
            console.error('❌ Failed to load font sprite:', error);
            throw error;
        }
    }
    
    /**
     * Get texture for a specific character frame
     * @param {number} frameIndex - Frame index (0-287 for all 3 styles)
     * @returns {PIXI.Texture|null} - Texture for the frame or null if not found
     */
    getCharTexture(frameIndex) {
        if (!this.fontSprite || !this.fontSprite.pixiFrameTextures) {
            console.warn(`⚠️ Font sprite not loaded or textures not ready`);
            return null;
        }
        
        const maxFrames = this.fontSprite.pixiFrameTextures.length;
        if (frameIndex < 0 || frameIndex >= maxFrames) {
            console.warn(`⚠️ Frame index ${frameIndex} out of range (0-${maxFrames - 1})`);
            return null;
        }
        
        const texture = this.fontSprite.pixiFrameTextures[frameIndex];
        if (!texture) {
            console.warn(`⚠️ Texture at frame ${frameIndex} is null`);
            return null;
        }
        
        return texture;
    }
    
    /**
     * Get the font sprite instance
     * @returns {Sprite|null}
     */
    getFontSprite() {
        return this.fontSprite;
    }
    
    /**
     * Check if fonts are loaded
     * @returns {boolean}
     */
    isLoaded() {
        return this.loaded;
    }
}

// Create global singleton
if (typeof window !== 'undefined' && !window.FONT_IMAGE_POOL) {
    window.FONT_IMAGE_POOL = new FontImagePool();
}

