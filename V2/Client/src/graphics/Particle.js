/**
 * Particle.js
 * Individual particle in a particle system
 * 
 * Modern particle design:
 * - Lightweight data structure (no heavy objects)
 * - Delta time-based physics
 * - Poolable for performance
 */

class Particle {
    constructor() {
        // Position
        this.x = 0;
        this.y = 0;
        
        // Velocity (pixels per second)
        this.vx = 0;
        this.vy = 0;
        
        // Acceleration (for gravity, wind, etc.)
        this.ax = 0;
        this.ay = 0;
        
        // Lifetime
        this.age = 0;           // Current age in milliseconds
        this.lifetime = 1000;   // Total lifetime in milliseconds
        
        // Visual properties
        this.spriteIndex = 0;   // Which sprite to use
        this.frame = 0;         // Current animation frame
        this.alpha = 1.0;       // Opacity
        this.scale = 1.0;       // Size multiplier
        this.rotation = 0;      // Rotation in radians
        
        // Animation
        this.frameTime = 0;     // Time per frame (0 = no animation)
        this.maxFrames = 1;     // Number of frames in animation
        
        // Effect frames sequence (for custom frame sequences)
        this.frameFrom = 0;     // Start frame index
        this.frameTo = 0;       // End frame index
        this.frameReverse = false;  // Whether to play frames in reverse order (from > to)
        this.useCustomFrames = false;  // Whether to use custom frame sequence
        
        // Behavior modifiers
        this.fadeOut = false;   // Fade out over lifetime
        this.scaleStart = 1.0;  // Starting scale
        this.scaleEnd = 1.0;    // Ending scale
        
        // Active state
        this.active = false;
    }
    
    /**
     * Initialize particle with configuration
     */
    init(config) {
        this.x = config.x || 0;
        this.y = config.y || 0;
        this.vx = config.vx || 0;
        this.vy = config.vy || 0;
        this.ax = config.ax || 0;
        this.ay = config.ay || 0;
        
        this.age = 0;
        this.lifetime = config.lifetime || 1000;
        
        this.spriteIndex = config.spriteIndex || 0;
        this.frame = config.frame || 0;
        this.alpha = config.alpha !== undefined ? config.alpha : 1.0;
        this.scale = config.scale || 1.0;
        this.rotation = config.rotation || 0;
        
        this.frameTime = config.frameTime || 0;
        this.maxFrames = config.maxFrames || 1;
        
        // Custom frame sequence
        this.frameFrom = config.frameFrom !== undefined ? config.frameFrom : 0;
        this.frameTo = config.frameTo !== undefined ? config.frameTo : 0;
        this.frameReverse = config.frameReverse !== undefined ? config.frameReverse : false;
        this.useCustomFrames = config.useCustomFrames || false;
        
        // If using custom frames, calculate maxFrames from frame range
        if (this.useCustomFrames) {
            // Calculate frame range (handle both forward and reverse)
            const minFrame = Math.min(this.frameFrom, this.frameTo);
            const maxFrame = Math.max(this.frameFrom, this.frameTo);
            this.maxFrames = maxFrame - minFrame + 1;
        }
        
        this.fadeOut = config.fadeOut || false;
        this.scaleStart = config.scaleStart !== undefined ? config.scaleStart : 1.0;
        this.scaleEnd = config.scaleEnd !== undefined ? config.scaleEnd : 1.0;
        
        this.active = true;
    }
    
    /**
     * Update particle physics and animation
     * @param {number} deltaTime - Time elapsed since last update (ms)
     */
    update(deltaTime) {
        if (!this.active) return;
        
        const dt = deltaTime / 1000; // Convert to seconds
        
        // Update age
        this.age += deltaTime;
        
        // Check if particle has expired
        if (this.age >= this.lifetime) {
            this.active = false;
            return;
        }
        
        // Calculate lifetime progress (0.0 to 1.0)
        const progress = this.age / this.lifetime;
        
        // Update velocity (apply acceleration)
        this.vx += this.ax * dt;
        this.vy += this.ay * dt;
        
        // Update position (apply velocity)
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        
        // Update visual properties based on lifetime
        if (this.fadeOut) {
            this.alpha = 1.0 - progress;
        }
        
        // Interpolate scale
        if (this.scaleStart !== this.scaleEnd) {
            this.scale = this.scaleStart + (this.scaleEnd - this.scaleStart) * progress;
        }
        
        // Update animation frame
        if (this.maxFrames > 1 && this.frameTime > 0) {
            if (this.useCustomFrames) {
                // Use custom frame sequence with loop support
                this._updateCustomFrameSequence();
            } else {
                // Use simple sequential frames (play once, no loop)
                const frameProgress = this.age / this.frameTime;
                const currentFrame = Math.floor(frameProgress);
                
                if (currentFrame >= this.maxFrames) {
                    // Animation complete, particle should end
                    this.frame = this.maxFrames - 1; // Stay on last frame
                    this.active = false;
                    return;
                } else {
                    this.frame = currentFrame;
                }
            }
        }
    }
    
    /**
     * Update custom frame sequence with reverse support
     * Play animation once, then stop (no looping)
     * @private
     */
    _updateCustomFrameSequence() {
        const minFrame = Math.min(this.frameFrom, this.frameTo);
        const maxFrame = Math.max(this.frameFrom, this.frameTo);
        const frameRange = maxFrame - minFrame + 1;
        const totalFrameTime = frameRange * this.frameTime;
        
        // Check if animation has completed
        if (this.age >= totalFrameTime) {
            // Animation complete, stay on last frame and end particle
            this.frame = this.frameTo;
            this.active = false;
            return;
        }
        
        // Calculate current frame progress (0 to frameRange-1)
        const frameProgress = this.age / this.frameTime;
        const currentFrameIndex = Math.floor(frameProgress);
        const relativeFrame = Math.min(currentFrameIndex, frameRange - 1);
        
        if (this.frameReverse) {
            // Reverse order: play from high to low (e.g., 14,13,12,11,10)
            this.frame = this.frameFrom - relativeFrame;
        } else {
            // Forward order: play from low to high (e.g., 0,1,2,3)
            this.frame = this.frameFrom + relativeFrame;
        }
        
        // Ensure frame is within valid range
        this.frame = Math.max(minFrame, Math.min(maxFrame, this.frame));
    }
    
    /**
     * Reset particle to inactive state (for pooling)
     */
    reset() {
        this.active = false;
        this.age = 0;
        this.x = 0;
        this.y = 0;
        this.vx = 0;
        this.vy = 0;
        this.ax = 0;
        this.ay = 0;
        this.alpha = 1.0;
        this.scale = 1.0;
        this.rotation = 0;
        this.frame = 0;
        this.frameFrom = 0;
        this.frameTo = 0;
        this.frameReverse = false;
        this.useCustomFrames = false;
    }
}

/**
 * Particle pool for efficient memory management
 */
class ParticlePool {
    constructor(initialSize = 100) {
        this.pool = [];
        this.active = [];
        
        // Pre-allocate particles
        for (let i = 0; i < initialSize; i++) {
            this.pool.push(new Particle());
        }
    }
    
    /**
     * Get a particle from the pool
     */
    get() {
        let particle;
        
        if (this.pool.length > 0) {
            particle = this.pool.pop();
        } else {
            // Pool exhausted, create new particle
            particle = new Particle();
        }
        
        this.active.push(particle);
        return particle;
    }
    
    /**
     * Return a particle to the pool
     */
    release(particle) {
        particle.reset();
        
        // Remove from active list
        const index = this.active.indexOf(particle);
        if (index !== -1) {
            this.active.splice(index, 1);
        }
        
        // Return to pool
        this.pool.push(particle);
    }
    
    /**
     * Update all active particles
     */
    updateAll(deltaTime) {
        for (let i = this.active.length - 1; i >= 0; i--) {
            const particle = this.active[i];
            particle.update(deltaTime);
            
            // Auto-release inactive particles
            if (!particle.active) {
                this.release(particle);
            }
        }
    }
    
    /**
     * Get all active particles
     */
    getActive() {
        return this.active;
    }
    
    /**
     * Clear all active particles
     */
    clear() {
        for (let i = this.active.length - 1; i >= 0; i--) {
            this.release(this.active[i]);
        }
    }
}

// Particle pool is now managed by SpritePoolManager
// Access via window.PARTICLE_POOL (initialized lazily)
// See src/graphics/SpritePoolManager.js

