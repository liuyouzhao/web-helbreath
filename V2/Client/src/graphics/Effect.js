/**
 * Effect class for Helbreath Web Client
 * Ported from Effect.cpp
 */

class Effect {
    constructor(type, x, y, options = {}) {
        this.type = type;
        this.x = x;
        this.y = y;
        this.startX = x;
        this.startY = y;
        this.destX = options.destX || x;
        this.destY = options.destY || y;
        this.frame = options.startFrame || 0;
        this.maxFrame = options.maxFrame || 10;
        this.speed = options.speed || 1;
        this.sprite = options.sprite || null;
        this.isActive = true;
        this.lifetime = options.lifetime || 1000; // milliseconds
        this.createdTime = HBUtils.getTime();
        this.alpha = options.alpha || 1.0;
        this.scale = options.scale || 1.0;
        this.rotation = options.rotation || 0;
        this.rotationSpeed = options.rotationSpeed || 0;
        this.color = options.color || null;
    }
    
    /**
     * Update effect state
     * @param {number} deltaTime 
     */
    update(deltaTime) {
        if (!this.isActive) return;
        
        const currentTime = HBUtils.getTime();
        const elapsed = currentTime - this.createdTime;
        
        // Check lifetime
        if (elapsed >= this.lifetime) {
            this.isActive = false;
            return;
        }
        
        // Update frame
        this.frame += this.speed * deltaTime / 16.67; // Normalized to 60 FPS
        if (this.frame >= this.maxFrame) {
            if (this.type === Effect.TYPE_LOOP) {
                this.frame = 0;
            } else {
                this.isActive = false;
                return;
            }
        }
        
        // Update position (for moving effects)
        if (this.destX !== this.startX || this.destY !== this.startY) {
            const progress = Math.min(elapsed / this.lifetime, 1.0);
            this.x = HBUtils.lerp(this.startX, this.destX, progress);
            this.y = HBUtils.lerp(this.startY, this.destY, progress);
        }
        
        // Update rotation
        if (this.rotationSpeed !== 0) {
            this.rotation += this.rotationSpeed * deltaTime / 16.67;
        }
    }
    
    /**
     * Draw the effect
     * @param {Renderer} renderer 
     */
    draw(renderer) {
        if (!this.isActive || !this.sprite) return;
        
        const options = {
            alpha: this.alpha,
            scale: this.scale,
            rotation: this.rotation
        };
        
        if (this.color) {
            options.tint = this.color;
        }
        
        renderer.drawSprite(this.sprite, this.x, this.y, Math.floor(this.frame), options);
    }
    
    /**
     * Check if effect is finished
     */
    isFinished() {
        return !this.isActive;
    }
}

// Effect types
Effect.TYPE_ONCE = 0;
Effect.TYPE_LOOP = 1;
Effect.TYPE_FADE = 2;
Effect.TYPE_PROJECTILE = 3;

// Common effect type IDs (partial)
Effect.ID = {
    SPARK: 1,
    FIRE: 2,
    LIGHTNING: 3,
    HEAL: 4,
    POISON: 5,
    ICE: 6,
    EXPLOSION: 7,
    SMOKE: 8,
    BLOOD: 9,
    MAGIC_MISSILE: 10
};

/**
 * Effect Manager to handle multiple effects
 */
class EffectManager {
    constructor() {
        this.effects = [];
        this.maxEffects = HB_CONSTANTS.MAX.EFFECTS;
    }
    
    /**
     * Add a new effect
     * @param {Effect} effect 
     */
    addEffect(effect) {
        // Remove inactive effects if at max
        if (this.effects.length >= this.maxEffects) {
            this.effects = this.effects.filter(e => e.isActive);
        }
        
        if (this.effects.length < this.maxEffects) {
            this.effects.push(effect);
        }
    }
    
    /**
     * Create and add a new effect
     * @param {number} type 
     * @param {number} x 
     * @param {number} y 
     * @param {Object} options 
     */
    createEffect(type, x, y, options = {}) {
        const effect = new Effect(type, x, y, options);
        this.addEffect(effect);
        return effect;
    }
    
    /**
     * Update all effects
     * @param {number} deltaTime 
     */
    update(deltaTime) {
        for (const effect of this.effects) {
            effect.update(deltaTime);
        }
        
        // Remove finished effects
        this.effects = this.effects.filter(e => !e.isFinished());
    }
    
    /**
     * Draw all effects
     * @param {Renderer} renderer 
     */
    draw(renderer) {
        for (const effect of this.effects) {
            effect.draw(renderer);
        }
    }
    
    /**
     * Clear all effects
     */
    clear() {
        this.effects = [];
    }
    
    /**
     * Get active effect count
     */
    getCount() {
        return this.effects.length;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Effect, EffectManager };
}

