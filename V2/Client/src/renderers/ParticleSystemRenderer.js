/**
 * ParticleSystemRenderer.js
 * Renders complete particle systems with multiple emitters
 * 
 * Responsibilities:
 * - Manage multiple particle emitters
 * - Batch render all particles efficiently
 * - Handle particle system lifecycle
 */

class ParticleSystemRenderer {
    constructor() {
        this.effectRenderer = window.EFFECT_RENDERER;
        this.emitters = [];
    }
    
    /**
     * Add a particle emitter to the system
     */
    addEmitter(emitter) {
        this.emitters.push(emitter);
        emitter.start();
    }
    
    /**
     * Remove an emitter
     */
    removeEmitter(emitter) {
        const index = this.emitters.indexOf(emitter);
        if (index !== -1) {
            emitter.clear();
            this.emitters.splice(index, 1);
        }
    }
    
    /**
     * Update all emitters and particles
     * @param {number} deltaTime - Time elapsed since last update (ms)
     */
    update(deltaTime) {
        // Update global particle pool
        window.PARTICLE_POOL.updateAll(deltaTime);
        
        // Update emitters
        for (let i = this.emitters.length - 1; i >= 0; i--) {
            const emitter = this.emitters[i];
            emitter.update(deltaTime);
            
            // Remove finished emitters
            if (emitter.isFinished()) {
                this.removeEmitter(emitter);
            }
        }
    }
    
    /**
     * Render all particles
     * @param {PIXI.Container} container - PixiJS container
     */
    render(container) {
        // Get all active particles from all emitters
        const allParticles = [];
        
        for (const emitter of this.emitters) {
            const particles = emitter.getParticles();
            allParticles.push(...particles);
        }
        
        
        // Sort particles by Y position for proper depth ordering
        allParticles.sort((a, b) => a.y - b.y);
        
        // Render each particle
        for (const particle of allParticles) {
            this.effectRenderer.renderParticle(container, particle);
        }
    }
    
    /**
     * Create and add effect from preset
     * @param {string} presetName - Particle preset name
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {number} spriteIndex - Effect sprite index
     */
    createEffect(presetName, x, y, spriteIndex) {
        const emitter = createEmitterFromPreset(presetName, x, y, spriteIndex);
        if (emitter) {
            this.addEmitter(emitter);
        }
        return emitter;
    }
    
    /**
     * Clear all emitters and particles
     */
    clear() {
        for (const emitter of this.emitters) {
            emitter.clear();
        }
        this.emitters = [];
        window.PARTICLE_POOL.clear();
    }
    
    /**
     * Get active particle count
     */
    getActiveParticleCount() {
        let count = 0;
        for (const emitter of this.emitters) {
            count += emitter.getParticles().length;
        }
        return count;
    }
}

// Create global singleton
if (typeof window !== 'undefined' && !window.PARTICLE_SYSTEM_RENDERER) {
    window.PARTICLE_SYSTEM_RENDERER = new ParticleSystemRenderer();
}

