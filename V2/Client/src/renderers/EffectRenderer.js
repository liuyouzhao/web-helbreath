/**
 * EffectRenderer.js
 * Renders individual effect sprites
 * 
 * Responsibilities:
 * - Render effect sprites with proper positioning
 * - Support animation frames
 * - Apply visual transformations (alpha, scale, rotation)
 */

class EffectRenderer {
    constructor() {
        this.spriteManager = window.EFFECTS_SPRITE_MANAGER;
    }
    
    /**
     * Render an effect sprite
     * @param {PIXI.Container} container - PixiJS container to render to
     * @param {number} spriteIndex - Global sprite index
     * @param {number} x - X position (pixels)
     * @param {number} y - Y position (pixels)
     * @param {number} frame - Animation frame
     * @param {Object} options - Rendering options
     */
    render(container, spriteIndex, x, y, frame = 0, options = {}) {
        const {
            alpha = 1.0,
            scale = 1.0,
            rotation = 0,
            tint = 0xFFFFFF,
            blendMode = 'normal',
            zIndex = 0
        } = options;
        
        // Get texture from sprite manager
        const texture = this.spriteManager.getTexture(spriteIndex);
        if (!texture) {
            return;
        }
        
        // Get sprite from pool
        const sprite = window.PIXI_SPRITE_POOL.get();
        if (!sprite) {
            return;
        }
        
        // Configure sprite
        sprite.texture = texture;
        sprite.x = x;
        sprite.y = y;
        sprite.alpha = alpha;
        sprite.scale.set(scale, scale);
        sprite.rotation = rotation;
        sprite.tint = tint;
        sprite.blendMode = blendMode;
        sprite.zIndex = zIndex;
        sprite.visible = true;
        
        // Center anchor point
        sprite.anchor.set(0.5, 0.5);
        
        // Add to container
        container.addChild(sprite);
    }
    
    /**
     * Render a particle
     * @param {PIXI.Container} container - PixiJS container
     * @param {Particle} particle - Particle instance
     */
    renderParticle(container, particle) {
        if (!particle.active) return;
        
        this.render(
            container,
            particle.spriteIndex,
            particle.x,
            particle.y,
            particle.frame,
            {
                alpha: particle.alpha,
                scale: particle.scale,
                rotation: particle.rotation,
                blendMode: 'add'  // Additive blending for glowing effects
            }
        );
    }
}

// Create global singleton
if (typeof window !== 'undefined' && !window.EFFECT_RENDERER) {
    window.EFFECT_RENDERER = new EffectRenderer();
}

