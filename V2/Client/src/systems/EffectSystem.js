/**
 * EffectSystem.js
 * High-level effect management system
 * 
 * Responsibilities:
 * - Create effects by type
 * - Manage effect lifecycle
 * - Integrate with game events (combat, magic, etc.)
 * - Provide simple API for creating effects
 */

class EffectSystem {
    constructor() {
        this.particleSystemRenderer = window.PARTICLE_SYSTEM_RENDERER;
        this.activeEffects = [];
        this.effectIdCounter = 0;
    }
    
    /**
     * Create a critical strike effect (blood/spark)
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {number} weaponType - Weapon type (determines effect variation)
     */
    createCriticalStrike(x, y, weaponType = 0) {
        // Critical strikes use sprite 8 (blood/spark from effect.pak)
        const spriteIndex = 8;
        
        // Use blood spray preset
        const emitter = this.particleSystemRenderer.createEffect(
            'BLOOD_SPRAY',
            x,
            y,
            spriteIndex
        );
        
        return this.registerEffect(emitter, 'critical-strike');
    }
    
    /**
     * Create a magic impact effect
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {string} magicType - Type of magic ('fire', 'ice', 'lightning', etc.)
     */
    createMagicImpact(x, y, magicType = 'fire') {
        let spriteIndex = 0;
        let presetName = 'MAGIC_EXPLOSION';
        
        // Select sprite based on magic type
        switch (magicType) {
            case 'fire':
                spriteIndex = 1;  // Fireball sprite
                break;
            case 'ice':
                spriteIndex = 21;  // Ice sprite from effect4.pak
                break;
            case 'lightning':
                spriteIndex = 2;  // Lightning sprite
                break;
            default:
                spriteIndex = 0;
        }
        
        const emitter = this.particleSystemRenderer.createEffect(
            presetName,
            x,
            y,
            spriteIndex
        );
        
        return this.registerEffect(emitter, `magic-impact-${magicType}`);
    }
    
    /**
     * Create a heal effect (sparkles)
     * @param {number} x - X position
     * @param {number} y - Y position
     */
    createHealEffect(x, y) {
        const spriteIndex = 5;  // Heal sprite
        
        const emitter = this.particleSystemRenderer.createEffect(
            'HEAL_SPARKLES',
            x,
            y,
            spriteIndex
        );
        
        return this.registerEffect(emitter, 'heal');
    }
    
    /**
     * Create a poison cloud effect
     * @param {number} x - X position
     * @param {number} y - Y position
     */
    createPoisonCloud(x, y) {
        const spriteIndex = 23;  // Poison cloud sprite from effect4.pak
        
        const emitter = this.particleSystemRenderer.createEffect(
            'POISON_CLOUD',
            x,
            y,
            spriteIndex
        );
        
        return this.registerEffect(emitter, 'poison-cloud');
    }
    
    /**
     * Create a custom effect from preset
     * @param {string} presetName - Particle preset name
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {number} spriteIndex - Effect sprite index
     * @param {string} effectType - Effect type for tracking
     */
    createCustomEffect(presetName, x, y, spriteIndex, effectType = 'custom') {
        const emitter = this.particleSystemRenderer.createEffect(
            presetName,
            x,
            y,
            spriteIndex
        );
        
        return this.registerEffect(emitter, effectType);
    }
    
    /**
     * Register an effect for tracking
     */
    registerEffect(emitter, type) {
        const effectId = this.effectIdCounter++;
        
        this.activeEffects.push({
            id: effectId,
            type: type,
            emitter: emitter,
            createdAt: performance.now()
        });
        
        return effectId;
    }
    
    /**
     * Remove an effect by ID
     */
    removeEffect(effectId) {
        const index = this.activeEffects.findIndex(e => e.id === effectId);
        if (index !== -1) {
            const effect = this.activeEffects[index];
            if (effect.emitter) {
                this.particleSystemRenderer.removeEmitter(effect.emitter);
            }
            this.activeEffects.splice(index, 1);
        }
    }
    
    /**
     * Update all effects
     * @param {number} deltaTime - Time elapsed since last update (ms)
     */
    update(deltaTime) {
        this.particleSystemRenderer.update(deltaTime);
        
        // Clean up finished effects
        this.activeEffects = this.activeEffects.filter(effect => {
            if (effect.emitter && effect.emitter.isFinished()) {
                return false;
            }
            return true;
        });
    }
    
    /**
     * Render all effects
     * @param {PIXI.Container} container - PixiJS container
     */
    render(container) {
        this.particleSystemRenderer.render(container);
    }
    
    /**
     * Clear all effects
     */
    clear() {
        this.particleSystemRenderer.clear();
        this.activeEffects = [];
    }
    
    /**
     * Get active effect count
     */
    getActiveEffectCount() {
        return this.activeEffects.length;
    }
    
    /**
     * Get active particle count
     */
    getActiveParticleCount() {
        return this.particleSystemRenderer.getActiveParticleCount();
    }
    
    /**
     * Get statistics
     */
    getStats() {
        return {
            effects: this.getActiveEffectCount(),
            particles: this.getActiveParticleCount(),
            emitters: this.particleSystemRenderer.emitters.length
        };
    }
}

// Create global singleton
if (typeof window !== 'undefined' && !window.EFFECT_SYSTEM) {
    window.EFFECT_SYSTEM = new EffectSystem();
}

