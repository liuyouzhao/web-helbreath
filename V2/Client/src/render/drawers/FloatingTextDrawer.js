/**
 * FloatingTextDrawer.js
 * Renders floating text using font sprites
 */

class FloatingTextDrawer {
    constructor() {
        this.fontPool = null;
    }
    
    /**
     * Initialize drawer with font pool
     */
    init() {
        this.fontPool = window.FONT_IMAGE_POOL;
    }
    
    /**
     * Render all floating texts
     * @param {PIXI.Container} container - PixiJS container
     */
    render(container) {
        if (!this.fontPool || !this.fontPool.isLoaded()) {
            return;
        }
        
        const floatingTextSystem = window.FLOATING_TEXT_SYSTEM;
        if (!floatingTextSystem) {
            return;
        }
        
        const activeTexts = floatingTextSystem.getActiveTexts();
        
        for (const textConfig of activeTexts) {
            this.renderText(container, textConfig);
        }
    }
    
    /**
     * Render a single floating text
     * @param {PIXI.Container} container - PixiJS container
     * @param {Object} textConfig - Text configuration
     */
    renderText(container, textConfig) {
        const { text, x, y, frames, color, scale, alpha } = textConfig;
        
        if (!frames || frames.length === 0) {
            return;
        }
        
        // Get character spacing (assuming fixed-width font)
        const charSpacing = 8 * scale; // Adjust based on actual font width
        let currentX = x;
        
        // Center the text horizontally
        const totalWidth = (frames.length - 1) * charSpacing;
        currentX = x - totalWidth / 2;
        
        // Render each character
        for (let i = 0; i < frames.length; i++) {
            const frameIndex = frames[i];
            const texture = this.fontPool.getCharTexture(frameIndex);
            
            if (!texture) {
                console.warn(`⚠️ Failed to get texture for frame ${frameIndex} (char: ${text[i]})`);
                continue;
            }
            
            // Get sprite from pool
            const sprite = window.PIXI_SPRITE_POOL.get();
            
            sprite.texture = texture;
            sprite.x = currentX;
            sprite.y = y;
            sprite.scale.set(scale, scale);
            sprite.alpha = alpha;
            
            // Apply color tint
            // Font textures are inverted (white) during loading, so tint works normally
            if (color && color !== '#FFFFFF' && color !== 0xFFFFFF) {
                // Convert color to number format (0xRRGGBB)
                let tintValue;
                if (typeof color === 'string') {
                    const hexColor = color.replace('#', '');
                    tintValue = parseInt(hexColor, 16);
                } else if (typeof color === 'number') {
                    tintValue = color;
                } else {
                    tintValue = 0xFFFFFF; // Default to white
                }
                sprite.tint = tintValue;
            } else {
                sprite.tint = 0xFFFFFF; // White (no tint)
            }
            
            // Check texture validity (but don't skip if invalid, try to render anyway)
            if (sprite.texture && sprite.texture.valid === false) {
                console.warn(`⚠️ Texture at frame ${frameIndex} is invalid`);
            }
            
            sprite.anchor.set(0.5, 0.5);
            sprite.visible = true;
            
            container.addChild(sprite);
            
            // Move to next character position
            currentX += charSpacing;
        }
    }
}

// Create global singleton
if (typeof window !== 'undefined' && !window.FLOATING_TEXT_DRAWER) {
    window.FLOATING_TEXT_DRAWER = new FloatingTextDrawer();
}

