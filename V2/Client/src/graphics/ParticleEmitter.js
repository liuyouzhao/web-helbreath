/**
 * ParticleEmitter.js
 * Emits and manages particles for visual effects
 * 
 * Modern emitter design:
 * - Configuration-driven (use presets from EffectPakMapping)
 * - Delta time-based updates
 * - Supports burst and continuous emission
 */

class ParticleEmitter {
    constructor(config = {}) {
        // Position
        this.x = config.x || 0;
        this.y = config.y || 0;
        
        // Emission configuration
        this.particleCount = config.particleCount || 10;
        this.lifetime = config.lifetime || 1000;
        this.speed = config.speed || { min: 50, max: 150 };
        this.angle = config.angle || { min: 0, max: 360 };
        this.gravity = config.gravity || 0;
        
        // Visual configuration
        this.spriteIndex = config.spriteIndex || 0;
        this.fadeOut = config.fadeOut !== undefined ? config.fadeOut : true;
        this.scale = config.scale || { start: 1.0, end: 0.5 };
        
        // Animation configuration
        this.frameTime = config.frameTime || 0;
        this.maxFrames = config.maxFrames || 1;
        
        // Effect frames sequence (for custom frame sequences)
        this.frameFrom = config.frameFrom !== undefined ? config.frameFrom : 0;
        this.frameTo = config.frameTo !== undefined ? config.frameTo : 0;
        this.frameReverse = config.frameReverse !== undefined ? config.frameReverse : false;
        this.useCustomFrames = config.useCustomFrames || false;
        
        // Emission mode
        this.mode = config.mode || 'burst';  // 'burst', 'continuous', 'cone', 'beam', 'ring', 'line'
        this.emissionRate = config.emissionRate || 10;  // Particles per second (for continuous mode)
        
        // Pattern-specific configuration
        this.pattern = config.pattern || 'splash';  // 'splash', 'directional', 'beam', 'ring', 'strip', 'spiral'
        this.direction = config.direction || 0;     // Direction in degrees (for directional patterns)
        this.spread = config.spread || 45;          // Spread angle in degrees (for cone patterns)
        this.stripWidth = config.stripWidth || 100; // Width of strip (for strip pattern)
        this.stripHeight = config.stripHeight || 50; // Height of strip (for strip pattern)
        
        // State
        this.active = false;
        this.emittedCount = 0;
        this.timeSinceLastEmit = 0;
        
        // Track emitted particles
        this.particles = [];
    }
    
    /**
     * Start emitting particles
     */
    start() {
        this.active = true;
        this.emittedCount = 0;
        this.timeSinceLastEmit = 0;
        
        if (this.mode === 'burst') {
            this.emitBurst();
        }
    }
    
    /**
     * Stop emitting particles
     */
    stop() {
        this.active = false;
    }
    
    /**
     * Emit a burst of particles all at once
     */
    emitBurst() {
        for (let i = 0; i < this.particleCount; i++) {
            this.emitParticle();
        }
    }
    
    /**
     * Emit a single particle based on emission pattern
     */
    emitParticle() {
        const particle = window.PARTICLE_POOL.get();
        
        // Calculate position and velocity based on pattern
        const particleConfig = this._calculateParticleConfig();
        
        // Calculate minimum lifetime to play all animation frames
        let particleLifetime = this.lifetime;
        if (this.useCustomFrames) {
            // Custom frame sequence: calculate duration based on frame range
            const minFrame = Math.min(this.frameFrom, this.frameTo);
            const maxFrame = Math.max(this.frameFrom, this.frameTo);
            const frameRange = maxFrame - minFrame + 1;
            const singleCycleDuration = frameRange * this.frameTime;
            // Ensure lifetime covers at least one complete cycle
            particleLifetime = Math.max(particleLifetime, singleCycleDuration);
        } else if (this.maxFrames > 1 && this.frameTime > 0) {
            // Simple sequential frames: ensure lifetime covers all frames
            const animationDuration = this.frameTime * this.maxFrames;
            particleLifetime = Math.max(particleLifetime, animationDuration);
        }
        
        // Initialize particle with animation support
        particle.init({
            x: particleConfig.x,
            y: particleConfig.y,
            vx: particleConfig.vx,
            vy: particleConfig.vy,
            ax: 0,
            ay: this.gravity,
            lifetime: particleLifetime,
            spriteIndex: this.spriteIndex,
            fadeOut: this.fadeOut,
            scaleStart: this.scale.start,
            scaleEnd: this.scale.end,
            frameTime: this.frameTime,
            maxFrames: this.maxFrames,
            frame: this.useCustomFrames ? this.frameFrom : 0,  // Start at frameFrom if custom, else 0
            frameFrom: this.frameFrom,
            frameTo: this.frameTo,
            frameReverse: this.frameReverse,
            useCustomFrames: this.useCustomFrames
        });
        
        this.particles.push(particle);
        this.emittedCount++;
        
        return particle;
    }
    
    /**
     * Calculate particle position and velocity based on emission pattern
     * @private
     */
    _calculateParticleConfig() {
        switch (this.pattern) {
            case 'splash':
                return this._patternSplash();
            case 'directional':
                return this._patternDirectional();
            case 'beam':
                return this._patternBeam();
            case 'ring':
                return this._patternRing();
            case 'strip':
                return this._patternStrip();
            case 'spiral':
                return this._patternSpiral();
            default:
                return this._patternSplash();
        }
    }
    
    /**
     * Pattern: Splash (360° explosion, random directions)
     */
    _patternSplash() {
        const randomAngle = Math.random() * Math.PI * 2;
        const randomSpeed = this.speed.min + Math.random() * (this.speed.max - this.speed.min);
        
        return {
            x: this.x,
            y: this.y,
            vx: Math.cos(randomAngle) * randomSpeed,
            vy: Math.sin(randomAngle) * randomSpeed
        };
    }
    
    /**
     * Pattern: Directional (cone-shaped emission in specific direction)
     */
    _patternDirectional() {
        const dirRad = this.direction * Math.PI / 180;
        const spreadRad = this.spread * Math.PI / 180;
        
        // Random angle within cone
        const randomOffset = (Math.random() - 0.5) * spreadRad;
        const angle = dirRad + randomOffset;
        
        // Random speed
        const randomSpeed = this.speed.min + Math.random() * (this.speed.max - this.speed.min);
        
        return {
            x: this.x,
            y: this.y,
            vx: Math.cos(angle) * randomSpeed,
            vy: Math.sin(angle) * randomSpeed
        };
    }
    
    /**
     * Pattern: Beam (tight directional beam with minimal spread)
     */
    _patternBeam() {
        const dirRad = this.direction * Math.PI / 180;
        
        // Very tight spread (5 degrees)
        const tightSpread = 5 * Math.PI / 180;
        const randomOffset = (Math.random() - 0.5) * tightSpread;
        const angle = dirRad + randomOffset;
        
        // Consistent speed (less randomness)
        const avgSpeed = (this.speed.min + this.speed.max) / 2;
        const speedVariation = (this.speed.max - this.speed.min) * 0.2;
        const randomSpeed = avgSpeed + (Math.random() - 0.5) * speedVariation;
        
        return {
            x: this.x,
            y: this.y,
            vx: Math.cos(angle) * randomSpeed,
            vy: Math.sin(angle) * randomSpeed
        };
    }
    
    /**
     * Pattern: Ring (circular emission, particles move outward from center)
     */
    _patternRing() {
        // Evenly distributed angles around circle
        const angleStep = (Math.PI * 2) / this.particleCount;
        const angle = angleStep * this.emittedCount + (Math.random() - 0.5) * 0.2;
        
        // Random speed
        const randomSpeed = this.speed.min + Math.random() * (this.speed.max - this.speed.min);
        
        return {
            x: this.x,
            y: this.y,
            vx: Math.cos(angle) * randomSpeed,
            vy: Math.sin(angle) * randomSpeed
        };
    }
    
    /**
     * Pattern: Strip (particles spawn randomly within a rectangular area)
     */
    _patternStrip() {
        const dirRad = this.direction * Math.PI / 180;
        
        // Random position within strip area
        const offsetX = (Math.random() - 0.5) * this.stripWidth;
        const offsetY = (Math.random() - 0.5) * this.stripHeight;
        
        // Rotate offset by direction
        const rotatedX = offsetX * Math.cos(dirRad) - offsetY * Math.sin(dirRad);
        const rotatedY = offsetX * Math.sin(dirRad) + offsetY * Math.cos(dirRad);
        
        // Random velocity (can be small or zero for blinking effect)
        const randomSpeed = this.speed.min + Math.random() * (this.speed.max - this.speed.min);
        const randomAngle = Math.random() * Math.PI * 2;
        
        return {
            x: this.x + rotatedX,
            y: this.y + rotatedY,
            vx: Math.cos(randomAngle) * randomSpeed,
            vy: Math.sin(randomAngle) * randomSpeed
        };
    }
    
    /**
     * Pattern: Spiral (particles emit in a spiral pattern)
     */
    _patternSpiral() {
        // Angle increases with each particle
        const spiralSpeed = 0.5;  // How fast the spiral rotates
        const angle = this.emittedCount * spiralSpeed;
        
        // Distance from center increases with each particle
        const baseSpeed = (this.speed.min + this.speed.max) / 2;
        
        return {
            x: this.x,
            y: this.y,
            vx: Math.cos(angle) * baseSpeed,
            vy: Math.sin(angle) * baseSpeed
        };
    }
    
    /**
     * Update emitter (for continuous emission)
     */
    update(deltaTime) {
        if (!this.active) return;
        
        if (this.mode === 'continuous') {
            this.timeSinceLastEmit += deltaTime;
            
            const emitInterval = 1000 / this.emissionRate;
            
            while (this.timeSinceLastEmit >= emitInterval) {
                this.emitParticle();
                this.timeSinceLastEmit -= emitInterval;
            }
        }
        
        // Clean up inactive particles
        this.particles = this.particles.filter(p => p.active);
    }
    
    /**
     * Get all active particles from this emitter
     */
    getParticles() {
        return this.particles.filter(p => p.active);
    }
    
    /**
     * Check if emitter has finished (no active particles)
     */
    isFinished() {
        return !this.active && this.particles.every(p => !p.active);
    }
    
    /**
     * Clear all particles
     */
    clear() {
        for (const particle of this.particles) {
            if (particle.active) {
                window.PARTICLE_POOL.release(particle);
            }
        }
        this.particles = [];
    }
    
    /**
     * Set position
     */
    setPosition(x, y) {
        this.x = x;
        this.y = y;
    }
}

/**
 * Create emitter from preset configuration
 * Automatically detects and configures animation sequences
 * @param {string} presetName - Preset name
 * @param {number} x - X position
 * @param {number} y - Y position
 * @param {number} spriteIndex - Sprite index
 * @param {Object} [overrides] - Optional configuration overrides (e.g., { particleCount: 1 })
 */
function createEmitterFromPreset(presetName, x, y, spriteIndex, overrides = {}) {
    const preset = getParticlePreset(presetName);
    if (!preset) {
        console.warn(`⚠️ Unknown particle preset: ${presetName}`);
        return null;
    }
    
    // Get animation info from Sprite object
    // Each Sprite has brushes array - particles will play through all frames sequentially
    let frameTime = 0;
    let maxFrames = 1;
    
    if (typeof window !== 'undefined' && window.EFFECTS_SPRITE_MANAGER) {
        const sprite = window.EFFECTS_SPRITE_MANAGER.getSprite(spriteIndex);
        if (sprite && sprite.brushes && sprite.brushes.length > 0) {
            // Use brushes.length as the number of frames
            maxFrames = sprite.brushes.length;
            // If multiple frames, set frame time for animation (default 50ms per frame)
            if (maxFrames > 1) {
                frameTime = preset.frameTime !== undefined ? preset.frameTime : 50;
            }
        }
    }
    
    // If preset has animation config, use it (preset takes precedence)
    if (preset.frameTime !== undefined) {
        frameTime = preset.frameTime;
    }
    if (preset.maxFrames !== undefined) {
        maxFrames = preset.maxFrames;
    }
    
    // Apply overrides (overrides take precedence over preset)
    // Check if custom effect frames are provided
    const useCustomFrames = overrides.useCustomFrames || 
                            (overrides.frameFrom !== undefined && overrides.frameTo !== undefined);
    
    return new ParticleEmitter({
        x: x,
        y: y,
        spriteIndex: spriteIndex,
        particleCount: overrides.particleCount !== undefined ? overrides.particleCount : preset.particleCount,
        lifetime: overrides.lifetime !== undefined ? overrides.lifetime : preset.lifetime,
        speed: overrides.speed !== undefined ? overrides.speed : preset.speed,
        angle: overrides.angle !== undefined ? overrides.angle : preset.angle,
        gravity: overrides.gravity !== undefined ? overrides.gravity : preset.gravity,
        fadeOut: overrides.fadeOut !== undefined ? overrides.fadeOut : preset.fadeOut,
        scale: overrides.scale !== undefined ? overrides.scale : preset.scale,
        frameTime: overrides.frameTime !== undefined ? overrides.frameTime : frameTime,
        maxFrames: overrides.maxFrames !== undefined ? overrides.maxFrames : maxFrames,
        frameFrom: overrides.frameFrom !== undefined ? overrides.frameFrom : 0,
        frameTo: overrides.frameTo !== undefined ? overrides.frameTo : 0,
        frameReverse: overrides.frameReverse !== undefined ? overrides.frameReverse : false,
        useCustomFrames: useCustomFrames,
        mode: overrides.mode !== undefined ? overrides.mode : 'burst'
    });
}

