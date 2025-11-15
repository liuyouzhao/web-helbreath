/**
 * Shadow Renderer for Helbreath Web Client
 * Renders character shadows using PixiJS sprite pooling
 * Implements diagonal skew transformation for realistic shadow projection
 * 
 * Global singleton - access via SHADOW_RENDERER constant
 */

// Global shadow container reference (set by the application)
if (typeof window !== 'undefined') {
    window.PIXI_SHADOW_CONTAINER = null;
}

// Shadow sprite pool is now managed by SpritePoolManager
// See src/graphics/SpritePoolManager.js

class Shadow {
    constructor() {
        // Shadow transformation constants for left-down diagonal shadow
        this.skewX = 0.3;      // Skew to bottom-left
        this.scaleX = 1.0;     // Full horizontal width
        this.scaleY = 1.2;     // Vertical compression (40% height)
        
        // Shadow offset to attach at character's feet
        this.offsetX = 0;      // Shift shadow 5px left
        this.offsetY = 0;     // Shift shadow 15px down to ground level
    }
    
    /**
     * Render shadow for a sprite using pooled sprites
     * @param {PIXI.Container} _unusedContainer - Kept for API compatibility (shadows use global container)
     * @param {PIXI.Texture} texture - Source texture
     * @param {number} x - X position (character position)
     * @param {number} y - Y position (character position)
     * @param {number} zIndex - Z-index (shadows drawn before characters)
     */
    render(_unusedContainer, texture, x, y, zIndex = 0) {
        // Use global shadow container (set by the application)
        const shadowContainer = window.PIXI_SHADOW_CONTAINER;
        if (!shadowContainer) return;  // Shadow layer not initialized
        
        // Get sprite from SHADOW pool (separate from main sprite pool)
        const shadowSprite = window.PIXI_SHADOW_SPRITE_POOL.get();
        if (!shadowSprite) return;
        
        // Configure shadow sprite
        shadowSprite.texture = texture;
        
        // Set shadow to black tint
        shadowSprite.tint = 0x000000; // Black shadow
        
        // Set alpha for shadow (semi-transparent)
        shadowSprite.alpha = 0.5;
        
        // Set pivot point to middle-bottom of the sprite
        // This ensures transformations (skew, scale) happen around this point
        const pivotX = texture.width >> 1;   // Middle horizontally
        const pivotY = texture.height;      // Bottom of the sprite
        shadowSprite.pivot.set(pivotX, pivotY);
        
        // Position shadow at character's feet (offset down and left)
        // Since pivot is set, the position represents where the pivot point will be
        shadowSprite.x = x + (texture.width >> 1);
        shadowSprite.y = y + texture.height;
        
        // Apply shadow transformation (diagonal skew + compression)
        // These transformations now happen around the pivot point
        shadowSprite.skew.set(this.skewX, 0);    // Skew to bottom-left
        //shadowSprite.scale.set(this.scaleX, this.scaleY);  // Compress vertically
        
        // Add to dedicated shadow container (will be released during next frame cleanup)
        shadowContainer.addChild(shadowSprite);
    }
}

// Create global singleton instance
const SHADOW_RENDERER = new Shadow();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Shadow, SHADOW_RENDERER };
}

