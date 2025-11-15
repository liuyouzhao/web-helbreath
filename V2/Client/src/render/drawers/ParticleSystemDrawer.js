/**
 * ParticleSystemDrawer
 * Renders complete particle systems with multiple emitters
 */
class ParticleSystemDrawer {
    constructor() {
        // Get effect renderer (may be set later, so check on each render)
        this.emitters = [];
    }
    
    getEffectRenderer() {
        return window.EFFECT_RENDERER || window.EFFECT_DRAWER;
    }
    addEmitter(emitter) {
        this.emitters.push(emitter);
        emitter.start();
    }
    removeEmitter(emitter) {
        const index = this.emitters.indexOf(emitter);
        if (index !== -1) {
            emitter.clear();
            this.emitters.splice(index, 1);
        }
    }
    update(deltaTime) {
        window.PARTICLE_POOL.updateAll(deltaTime);
        for (let i = this.emitters.length - 1; i >= 0; i--) {
            const emitter = this.emitters[i];
            emitter.update(deltaTime);
            if (emitter.isFinished()) {
                this.removeEmitter(emitter);
            }
        }
    }
    render(container) {
        const effectRenderer = this.getEffectRenderer();
        if (!effectRenderer) {
            console.error('⚠️ ParticleSystemDrawer: EFFECT_RENDERER not found!');
            return;
        }
        
        const allParticles = [];
        for (const emitter of this.emitters) {
            const particles = emitter.getParticles();
            allParticles.push(...particles);
        }
        
        if (allParticles.length === 0) {
            // No particles to render (this is normal if no effects are active)
            return;
        }
        
        allParticles.sort((a, b) => a.y - b.y);
        for (const particle of allParticles) {
            effectRenderer.renderParticle(container, particle);
        }
    }
    createEffect(presetName, x, y, spriteIndex, overrides = {}) {
        const emitter = createEmitterFromPreset(presetName, x, y, spriteIndex, overrides);
        if (emitter) {
            this.addEmitter(emitter);
        }
        return emitter;
    }
    clear() {
        for (const emitter of this.emitters) {
            emitter.clear();
        }
        this.emitters = [];
        window.PARTICLE_POOL.clear();
    }
    getActiveParticleCount() {
        let count = 0;
        for (const emitter of this.emitters) {
            count += emitter.getParticles().length;
        }
        return count;
    }
}
if (typeof window !== 'undefined') {
    window.ParticleSystemDrawer = ParticleSystemDrawer;
    window.ParticleSystemRenderer = ParticleSystemDrawer;
    if (!window.PARTICLE_SYSTEM_DRAWER) {
        window.PARTICLE_SYSTEM_DRAWER = new ParticleSystemDrawer();
    }
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ParticleSystemDrawer;
    module.exports.ParticleSystemDrawer = ParticleSystemDrawer;
    module.exports.ParticleSystemRenderer = ParticleSystemDrawer;
}


