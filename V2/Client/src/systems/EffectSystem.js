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
        
        /**
         * Effect frames mapping structure:
         * {
         *   "pakFileName": {
         *     spriteIndex: {
         *       effectFrames: {
         *         "EffectName-Direction": { from: 0, to: 3 },
         *         ...
         *       }
         *     }
         *   }
         * }
         * 
         * Special values:
         * - "Max" in 'to' field means the last frame (brushes.length - 1), resolved dynamically
         * - If from > to, frames play in reverse order (e.g., 14,13,12,11,10)
         * - Reserved indices (without effectFrames) play all frames sequentially (0 to Max)
         */
        this.EFFECT_FRAMES_MAPPING = {
            "effect": {
                0: {
                    effectFrames: {
                        "Lightning_Spot": { from: 0, to: 0 },
                        "Spot_Light": { from: 1, to: 1 }
                    }
                },
                1: {
                    // Reserved - play all frames sequentially
                },
                2: {
                    // Reserved - play all frames sequentially
                },
                3: {
                    effectFrames: {
                        "Fire_Explosion": { from: 0, to: "Max" }
                    }
                },
                4: {
                    effectFrames: {
                        "Magic_Glow": { from: 0, to: "Max" }
                    }
                },
                5: {
                    effectFrames: {
                        "Fire_Bolt_Up": { from: 0, to: 3 },
                        "Fire_Bolt_Up_Right": { from: 4, to: 7 },
                        "Fire_Bolt_Right": { from: 8, to: 11 },
                        "Fire_Bolt_Down_Right": { from: 12, to: 15 },
                        "Fire_Bolt_Down": { from: 16, to: 19 },
                        "Fire_Bolt_Down_Left": { from: 20, to: 23 },
                        "Fire_Bolt_Left": { from: 24, to: 27 },
                        "Fire_Bolt_Up_Left": { from: 28, to: 31 }
                    }
                },
                6: {
                    effectFrames: {
                        "Lightning_Strike_Ground_Circle": { from: 0, to: "Max" }
                    }
                },
                7: {
                    effectFrames: {
                        "Arraw_Flying_Up": { from: 0, to: 0 },
                        "Array_Flying_Up_Right": { from: 1, to: 1 },
                        "Arraw_Flying_Right": { from: 2, to: 6 },
                        "Array_Flying_Down_Right": { from: 7, to: 7 },
                        "Array_Flying_Down": { from: 8, to: 8 },
                        "Array_Flying_Down_Left": { from: 9, to: 9 },
                        "Arraw_Flying_Left": { from: 14, to: 10 },  // Reverse order
                        "Arraw_Flying_Up_Left": { from: 15, to: 15 }
                    }
                },
                8: {
                    effectFrames: {
                        "Metal_Strike_Spark": { from: 0, to: "Max" }
                    }
                },
                9: {
                    effectFrames: {
                        "Fire_Ground": { from: 0, to: "Max" }
                    }
                }
            }
        };
    }
    
    /**
     * Get effect frame sequence by effect key
     * @param {string} effectKey - Effect key (e.g., "FireBall-Left")
     * @returns {Object|null} - { pakName, spriteIndex, from, to, reverse } or null if not found
     */
    getEffectFrameSequence(effectKey) {
        for (const [pakName, pakData] of Object.entries(this.EFFECT_FRAMES_MAPPING)) {
            for (const [spriteIndex, spriteData] of Object.entries(pakData)) {
                if (spriteData.effectFrames && spriteData.effectFrames[effectKey]) {
                    const frameInfo = spriteData.effectFrames[effectKey];
                    let from = frameInfo.from;
                    let to = frameInfo.to;
                    
                    // Resolve "Max" dynamically by getting sprite's brush count
                    if (to === "Max" || to === "max") {
                        const globalSpriteIndex = this._getGlobalSpriteIndex(pakName, parseInt(spriteIndex));
                        if (globalSpriteIndex !== null && typeof window !== 'undefined' && window.EFFECTS_SPRITE_MANAGER) {
                            const sprite = window.EFFECTS_SPRITE_MANAGER.getSprite(globalSpriteIndex);
                            if (sprite && sprite.brushes && sprite.brushes.length > 0) {
                                to = sprite.brushes.length - 1;
                            } else {
                                to = from; // Fallback if sprite not found
                            }
                        } else {
                            to = from; // Fallback if sprite manager not available
                        }
                    }
                    
                    // Check if reverse order (from > to)
                    const reverse = from > to;
                    
                    return {
                        pakName: pakName,
                        spriteIndex: parseInt(spriteIndex),
                        from: from,
                        to: to,
                        reverse: reverse
                    };
                }
            }
        }
        return null;
    }
    
    /**
     * Create effect by effect key (e.g., "FireBall-Left")
     * Uses EFFECT_FRAMES_MAPPING to find the correct sprite and frame sequence
     * @param {string} effectKey - Effect key (e.g., "FireBall-Left") or sprite index for reserved indices
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {Object} [overrides] - Optional configuration overrides
     * @returns {number|null} - Effect ID or null if effectKey not found
     */
    createEffectByKey(effectKey, x, y, overrides = {}) {
        const frameSequence = this.getEffectFrameSequence(effectKey);
        
        let globalSpriteIndex = null;
        let useCustomFrames = false;
        let frameFrom = 0;
        let frameTo = 0;
        let frameReverse = false;
        
        if (frameSequence) {
            // Found effect key in mapping
            globalSpriteIndex = this._getGlobalSpriteIndex(frameSequence.pakName, frameSequence.spriteIndex);
            if (globalSpriteIndex === null) {
                console.warn(`⚠️ Sprite ${frameSequence.spriteIndex} not found in ${frameSequence.pakName}`);
                return null;
            }
            useCustomFrames = true;
            frameFrom = frameSequence.from;
            frameTo = frameSequence.to;
            frameReverse = frameSequence.reverse;
        } else {
            // Check if it's a reserved index (play all frames sequentially)
            // Try to find sprite index directly in mapping
            for (const [pakName, pakData] of Object.entries(this.EFFECT_FRAMES_MAPPING)) {
                for (const [spriteIndex, spriteData] of Object.entries(pakData)) {
                    // Reserved indices have no effectFrames or empty effectFrames
                    if (!spriteData.effectFrames || Object.keys(spriteData.effectFrames).length === 0) {
                        const localIndex = parseInt(spriteIndex);
                        globalSpriteIndex = this._getGlobalSpriteIndex(pakName, localIndex);
                        if (globalSpriteIndex !== null) {
                            // Get sprite to determine max frames
                            if (typeof window !== 'undefined' && window.EFFECTS_SPRITE_MANAGER) {
                                const sprite = window.EFFECTS_SPRITE_MANAGER.getSprite(globalSpriteIndex);
                                if (sprite && sprite.brushes && sprite.brushes.length > 0) {
                                    useCustomFrames = true;
                                    frameFrom = 0;
                                    frameTo = sprite.brushes.length - 1;
                                    frameReverse = false;
                                    break;
                                }
                            }
                        }
                    }
                }
                if (globalSpriteIndex !== null) break;
            }
            
            if (globalSpriteIndex === null) {
                console.warn(`⚠️ Effect key "${effectKey}" not found in EFFECT_FRAMES_MAPPING`);
                return null;
            }
        }
        
        // Use a default preset (can be overridden)
        const presetName = overrides.presetName || 'MAGIC_EXPLOSION';
        
        // Create emitter with custom frame sequence
        // Disable all visual effects - only play animation frames
        const emitter = this.particleSystemRenderer.createEffect(
            presetName,
            x,
            y,
            globalSpriteIndex,
            {
                ...overrides,
                speed: overrides.speed !== undefined ? overrides.speed : { min: 0, max: 0 },  // No movement
                gravity: overrides.gravity !== undefined ? overrides.gravity : 0,  // No gravity
                fadeOut: overrides.fadeOut !== undefined ? overrides.fadeOut : false,  // No fading
                scale: overrides.scale !== undefined ? overrides.scale : { start: 1.0, end: 1.0 },  // No scale change
                frameFrom: frameFrom,
                frameTo: frameTo,
                frameReverse: frameReverse,
                useCustomFrames: useCustomFrames,
                frameTime: overrides.frameTime || 50  // Default 50ms per frame
            }
        );
        
        return this.registerEffect(emitter, effectKey);
    }
    
    /**
     * Get global sprite index from pak name and local index
     * @private
     */
    _getGlobalSpriteIndex(pakName, localIndex) {
        // Find the pak loading config to get startIndex
        if (typeof window === 'undefined' || !window.getEffectPakLoading) {
            console.warn('⚠️ getEffectPakLoading not available');
            return null;
        }
        
        const pakLoading = window.getEffectPakLoading();
        for (const config of pakLoading) {
            // Match pak name (e.g., "effect" matches "effect.pak")
            const configPakName = config.pak.replace(/\.pak$/, '');
            const targetPakName = pakName.replace(/\.pak$/, '');
            if (configPakName === targetPakName) {
                return config.start + localIndex;
            }
        }
        return null;
    }
    
    /**
     * Create a critical strike effect (blood/spark)
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {number} weaponType - Weapon type (determines effect variation)
     * @param {Object} [overrides] - Optional configuration overrides
     */
    createCriticalStrike(x, y, weaponType = 0, overrides = {}) {
        // Critical strikes use sprite 8 (blood/spark from effect.pak)
        const spriteIndex = 8;
        
        // Use blood spray preset
        const emitter = this.particleSystemRenderer.createEffect(
            'BLOOD_SPRAY',
            x,
            y,
            spriteIndex,
            overrides
        );
        
        return this.registerEffect(emitter, 'critical-strike');
    }
    
    /**
     * Create a magic impact effect
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {string} magicType - Type of magic ('fire', 'ice', 'lightning', etc.)
     * @param {Object} [overrides] - Optional configuration overrides
     */
    createMagicImpact(x, y, magicType = 'fire', overrides = {}) {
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
            spriteIndex,
            overrides
        );
        
        return this.registerEffect(emitter, `magic-impact-${magicType}`);
    }
    
    /**
     * Create a heal effect (sparkles)
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {Object} [overrides] - Optional configuration overrides
     */
    createHealEffect(x, y, overrides = {}) {
        const spriteIndex = 5;  // Heal sprite
        
        const emitter = this.particleSystemRenderer.createEffect(
            'HEAL_SPARKLES',
            x,
            y,
            spriteIndex,
            overrides
        );
        
        return this.registerEffect(emitter, 'heal');
    }
    
    /**
     * Create a poison cloud effect
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {Object} [overrides] - Optional configuration overrides
     */
    createPoisonCloud(x, y, overrides = {}) {
        const spriteIndex = 23;  // Poison cloud sprite from effect4.pak
        
        const emitter = this.particleSystemRenderer.createEffect(
            'POISON_CLOUD',
            x,
            y,
            spriteIndex,
            overrides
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
     * @param {Object} [overrides] - Optional configuration overrides
     */
    createCustomEffect(presetName, x, y, spriteIndex, effectType = 'custom', overrides = {}) {
        const emitter = this.particleSystemRenderer.createEffect(
            presetName,
            x,
            y,
            spriteIndex,
            overrides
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

