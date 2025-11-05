/**
 * SpritePoolManager.js
 * Centralized management of all sprite pools
 * 
 * Manages multiple sprite pools for different rendering contexts:
 * - Normal sprites (characters, items, etc.)
 * - Shadow sprites (character shadows)
 * - Effect sprites (particles, effects)
 * 
 * Benefits:
 * - Single source of truth for all pools
 * - Consistent pool behavior
 * - Easy to monitor and debug
 * - Prevents memory leaks
 */

class SpritePoolManager {
    constructor() {
        // PixiJS Sprite pools for rendering
        this.pools = {
            // Main sprite pool for characters, items, etc.
            normal: {
                pool: [],
                type: 'normal',
                stats: { acquired: 0, released: 0, created: 0 }
            },
            
            // Shadow sprite pool (separate to prevent contamination)
            shadow: {
                pool: [],
                type: 'shadow',
                stats: { acquired: 0, released: 0, created: 0 }
            },
            
            // Effect/particle sprite pool
            effect: {
                pool: [],
                type: 'effect',
                stats: { acquired: 0, released: 0, created: 0 }
            }
        };
        
        // Particle object pool (for Particle instances, not PixiJS sprites)
        this.particlePool = null;
    }
    
    /**
     * Initialize particle pool
     * @param {number} initialSize - Initial pool size
     */
    initializeParticlePool(initialSize = 500) {
        // Only initialize if ParticlePool class is available
        if (typeof ParticlePool !== 'undefined' && !this.particlePool) {
            this.particlePool = new ParticlePool(initialSize);
            console.log(`✅ Particle pool initialized with ${initialSize} particles`);
        }
    }
    
    /**
     * Get the particle pool
     */
    getParticlePool() {
        if (!this.particlePool && typeof ParticlePool !== 'undefined') {
            this.initializeParticlePool();
        }
        return this.particlePool;
    }
    
    /**
     * Get a sprite from a specific pool
     * @param {string} poolType - Pool type ('normal', 'shadow', 'effect')
     * @returns {PIXI.Sprite|null}
     */
    get(poolType = 'normal') {
        const poolData = this.pools[poolType];
        if (!poolData) {
            console.error(`❌ Unknown pool type: ${poolType}`);
            return null;
        }
        
        let sprite;
        
        if (poolData.pool.length > 0) {
            // Reuse existing sprite from pool
            sprite = poolData.pool.pop();
        } else {
            // Create new sprite
            if (typeof PIXI === 'undefined') {
                console.error('❌ PIXI is not available');
                return null;
            }
            sprite = new PIXI.Sprite();
            poolData.stats.created++;
        }
        
        // Mark sprite type
        sprite.spriteType = poolData.type;
        poolData.stats.acquired++;
        
        return sprite;
    }
    
    /**
     * Release a sprite back to its pool
     * @param {PIXI.Sprite} sprite - Sprite to release
     * @param {string} poolType - Optional pool type (auto-detected from sprite.spriteType if not provided)
     */
    release(sprite, poolType = null) {
        if (!sprite) return;
        
        // Auto-detect pool type from sprite
        const type = poolType || sprite.spriteType || 'normal';
        const poolData = this.pools[type];
        
        if (!poolData) {
            console.warn(`⚠️ Unknown pool type: ${type}, defaulting to normal`);
            poolType = 'normal';
        }
        
        // Reset sprite properties to prevent contamination
        this._resetSprite(sprite, type);
        
        // Return to pool
        poolData.pool.push(sprite);
        poolData.stats.released++;
    }
    
    /**
     * Release multiple sprites at once
     * @param {Array<PIXI.Sprite>} sprites - Array of sprites to release
     */
    releaseAll(sprites) {
        for (let i = 0; i < sprites.length; i++) {
            this.release(sprites[i]);
        }
    }
    
    /**
     * Reset sprite properties based on pool type
     * @private
     */
    _resetSprite(sprite, poolType) {
        // Common resets for all pools
        sprite.parent = null;  // Detach from parent
        sprite.texture = PIXI.Texture.EMPTY;
        sprite.visible = true;
        sprite.alpha = 1.0;
        sprite.rotation = 0;
        sprite.tint = 0xFFFFFF;
        sprite.blendMode = 'normal';
        sprite.scale.set(1, 1);
        sprite.anchor.set(0, 0);
        sprite.position.set(0, 0);
        
        // Pool-specific resets
        if (poolType === 'shadow') {
            // Shadows use special transformations
            sprite.pivot.set(0, 0);
            sprite.skew.set(0, 0);
        }
        
        // Clear type marker
        sprite.spriteType = undefined;
    }
    
    /**
     * Clear a specific pool (remove all sprites)
     * @param {string} poolType - Pool type to clear
     */
    clearPool(poolType) {
        const poolData = this.pools[poolType];
        if (!poolData) {
            console.warn(`⚠️ Unknown pool type: ${poolType}`);
            return;
        }
        
        poolData.pool = [];
        console.log(`🗑️ Cleared ${poolType} pool`);
    }
    
    /**
     * Clear all pools
     */
    clearAllPools() {
        for (const poolType in this.pools) {
            this.clearPool(poolType);
        }
        console.log('🗑️ Cleared all sprite pools');
    }
    
    /**
     * Get statistics for a specific pool
     * @param {string} poolType - Pool type
     * @returns {Object} Stats object
     */
    getPoolStats(poolType) {
        const poolData = this.pools[poolType];
        if (!poolData) {
            return null;
        }
        
        return {
            type: poolType,
            available: poolData.pool.length,
            created: poolData.stats.created,
            acquired: poolData.stats.acquired,
            released: poolData.stats.released,
            inUse: poolData.stats.acquired - poolData.stats.released
        };
    }
    
    /**
     * Get statistics for all pools
     * @returns {Object} All pool stats
     */
    getAllStats() {
        const stats = {};
        for (const poolType in this.pools) {
            stats[poolType] = this.getPoolStats(poolType);
        }
        return stats;
    }
    
    /**
     * Print pool statistics to console
     */
    printStats() {
        console.log('📊 Sprite Pool Statistics:');
        const allStats = this.getAllStats();
        for (const poolType in allStats) {
            const stats = allStats[poolType];
            console.log(`  ${poolType.toUpperCase()}:`);
            console.log(`    Available: ${stats.available}`);
            console.log(`    Created: ${stats.created}`);
            console.log(`    In Use: ${stats.inUse}`);
        }
    }
}

// Create global singleton instance
if (typeof window !== 'undefined' && !window.SPRITE_POOL_MANAGER) {
    window.SPRITE_POOL_MANAGER = new SpritePoolManager();
    
    // Create backward-compatible global pool references
    // These point to the centralized manager for legacy code
    
    window.PIXI_SPRITE_POOL = {
        get: () => window.SPRITE_POOL_MANAGER.get('normal'),
        release: (sprite) => window.SPRITE_POOL_MANAGER.release(sprite, 'normal'),
        releaseAll: (sprites) => window.SPRITE_POOL_MANAGER.releaseAll(sprites)
    };
    
    window.PIXI_SHADOW_SPRITE_POOL = {
        get: () => window.SPRITE_POOL_MANAGER.get('shadow'),
        release: (sprite) => window.SPRITE_POOL_MANAGER.release(sprite, 'shadow')
    };
    
    window.PIXI_EFFECT_SPRITE_POOL = {
        get: () => window.SPRITE_POOL_MANAGER.get('effect'),
        release: (sprite) => window.SPRITE_POOL_MANAGER.release(sprite, 'effect')
    };
    
    // Particle pool reference (initialized lazily when ParticlePool class is loaded)
    Object.defineProperty(window, 'PARTICLE_POOL', {
        get: () => window.SPRITE_POOL_MANAGER.getParticlePool(),
        configurable: true
    });
    
    console.log('✅ SpritePoolManager initialized with 3 sprite pools (normal, shadow, effect) + particle pool');
}

