/**
 * EffectPakMapping.js
 * Maps Effect PAK files to meaningful sprite indices and effect types
 * 
 * Based on Helbreath client source analysis (Game.cpp:3765-3795)
 * 
 * Two-layer system:
 * 1. PAK Loading: Maps PAK files to global sprite indices (0-299)
 * 2. Effect Types: Maps effect types to sprite indices and behaviors
 */

/**
 * Effect PAK file loading configuration
 * Maps PAK files to their starting index in the global sprite array
 */
const EFFECT_PAK_LOADING = [
    { pak: 'effect',    start: 0,  count: 10, alpha: false },  // Sprites 0-9
    { pak: 'effect2',   start: 10, count: 3,  alpha: false },  // Sprites 10-12
    { pak: 'effect3',   start: 13, count: 6,  alpha: false },  // Sprites 13-18
    { pak: 'effect4',   start: 19, count: 5,  alpha: false },  // Sprites 19-23
    { pak: 'effect5',   start: 24, count: 7,  alpha: false },  // Sprites 24-30
    { pak: 'effect6',   start: 40, count: 5,  alpha: false },  // Sprites 40-44
    { pak: 'effect7',   start: 45, count: 12, alpha: false },  // Sprites 45-56
    { pak: 'effect8',   start: 57, count: 9,  alpha: false },  // Sprites 57-65
    { pak: 'effect9',   start: 66, count: 21, alpha: false },  // Sprites 66-86
    { pak: 'effect10',  start: 87, count: 21, alpha: false },  // Sprites 87-107
    { pak: 'effect11',  start: 108, count: 10, alpha: false }, // Sprites 108-117
    { pak: 'effect11s', start: 118, count: 8,  alpha: false }, // Sprites 118-125
    { pak: 'effect12',  start: 126, count: 20, alpha: false }, // Sprites 126-145
    { pak: 'effect13',  start: 146, count: 26, alpha: false }, // Sprites 146-171
    { pak: 'effect14',  start: 172, count: 20, alpha: false }  // Sprites 172-191
];

/**
 * Effect type definitions
 * Maps effect type IDs to their sprites and behaviors
 */
const EFFECT_TYPES = {
    // ===== COMBAT EFFECTS (Types 20-27) =====
    // All critical strikes use sprite 8 (blood/spark)
    CRITICAL_STRIKE_1: { id: 20, sprite: 8, name: 'Critical Strike 1', category: 'combat' },
    CRITICAL_STRIKE_2: { id: 21, sprite: 8, name: 'Critical Strike 2', category: 'combat' },
    CRITICAL_STRIKE_3: { id: 22, sprite: 8, name: 'Critical Strike 3', category: 'combat' },
    CRITICAL_STRIKE_4: { id: 23, sprite: 8, name: 'Critical Strike 4', category: 'combat' },
    CRITICAL_STRIKE_5: { id: 24, sprite: 8, name: 'Critical Strike 5', category: 'combat' },
    CRITICAL_STRIKE_6: { id: 25, sprite: 8, name: 'Critical Strike 6', category: 'combat' },
    CRITICAL_STRIKE_7: { id: 26, sprite: 8, name: 'Critical Strike 7', category: 'combat' },
    CRITICAL_STRIKE_8: { id: 27, sprite: 8, name: 'Critical Strike 8', category: 'combat' },
    
    // ===== MAGIC EFFECTS =====
    MAGIC_MISSILE: { id: 1, sprite: 0, name: 'Magic Missile', category: 'magic' },
    FIREBALL: { id: 2, sprite: 1, name: 'Fireball', category: 'magic' },
    LIGHTNING: { id: 3, sprite: 2, name: 'Lightning', category: 'magic' },
    
    // Ice Magic (Types 41-46, use sprite 21 from effect4.pak)
    ICE_STRIKE_LARGE_1: { id: 41, sprite: 21, name: 'Ice Strike Large 1', category: 'magic', subtype: 'ice' },
    ICE_STRIKE_LARGE_2: { id: 42, sprite: 21, name: 'Ice Strike Large 2', category: 'magic', subtype: 'ice' },
    ICE_STRIKE_LARGE_3: { id: 43, sprite: 21, name: 'Ice Strike Large 3', category: 'magic', subtype: 'ice' },
    ICE_STRIKE_LARGE_4: { id: 44, sprite: 21, name: 'Ice Strike Large 4', category: 'magic', subtype: 'ice' },
    ICE_STRIKE_SMALL_1: { id: 45, sprite: 21, name: 'Ice Strike Small 1', category: 'magic', subtype: 'ice' },
    ICE_STRIKE_SMALL_2: { id: 46, sprite: 21, name: 'Ice Strike Small 2', category: 'magic', subtype: 'ice' },
    
    // Poison Cloud (Uses sprite 23 from effect4.pak)
    POISON_CLOUD_BEGIN: { id: 10, sprite: 23, name: 'Poison Cloud Begin', category: 'magic', subtype: 'poison' },
    POISON_CLOUD_LOOP:  { id: 11, sprite: 23, name: 'Poison Cloud Loop', category: 'magic', subtype: 'poison' },
    POISON_CLOUD_END:   { id: 12, sprite: 23, name: 'Poison Cloud End', category: 'magic', subtype: 'poison' },
    
    // ===== BUFF/DEBUFF EFFECTS =====
    HEAL_EFFECT: { id: 50, sprite: 5, name: 'Heal', category: 'buff' },
    PROTECTION_EFFECT: { id: 51, sprite: 6, name: 'Protection', category: 'buff' },
    POISON_EFFECT: { id: 52, sprite: 7, name: 'Poison', category: 'debuff' },
    
    // ===== ITEM EFFECTS =====
    ITEM_DROP: { id: 60, sprite: 3, name: 'Item Drop', category: 'item' },
    ITEM_PICKUP: { id: 61, sprite: 4, name: 'Item Pickup', category: 'item' },
    
    // ===== ENVIRONMENTAL EFFECTS =====
    TELEPORT_IN: { id: 70, sprite: 9, name: 'Teleport In', category: 'environmental' },
    TELEPORT_OUT: { id: 71, sprite: 9, name: 'Teleport Out', category: 'environmental' }
};

/**
 * Effect animation configurations
 * Defines how different effects animate
 */
const EFFECT_ANIMATIONS = {
    // Combat effects (critical strikes)
    COMBAT_HIT: {
        frames: 8,
        frameTime: 50,      // 50ms per frame
        loop: false,
        fadeOut: true
    },
    
    // Magic effects
    MAGIC_PROJECTILE: {
        frames: 16,
        frameTime: 60,
        loop: true,
        fadeOut: false
    },
    
    MAGIC_IMPACT: {
        frames: 12,
        frameTime: 40,
        loop: false,
        fadeOut: true
    },
    
    // Buff/Debuff effects
    BUFF_CONTINUOUS: {
        frames: 8,
        frameTime: 100,
        loop: true,
        fadeOut: false
    },
    
    // Environmental
    TELEPORT: {
        frames: 20,
        frameTime: 30,
        loop: false,
        fadeOut: true
    }
};

/**
 * Note: Animation frames are stored in Sprite objects themselves.
 * Each Sprite has a brushes array, and sprite.totalFrames = brushes.length.
 * The particle system automatically detects and uses these frames for animation.
 * No separate animation sequence mapping is needed.
 */

/**
 * Particle emitter presets
 * Defines how particles are emitted for different effect types
 */
const PARTICLE_PRESETS = {
    // Blood spray for critical hits (360° splash)
    BLOOD_SPRAY: {
        particleCount: 8,
        lifetime: 1500,
        speed: { min: 50, max: 150 },
        gravity: 200,
        fadeOut: true,
        scale: { start: 1.0, end: 0.3 },
        pattern: 'splash'
    },
    
    // Spark burst for critical hits
    SPARK_BURST: {
        particleCount: 12,
        lifetime: 1000,
        speed: { min: 100, max: 200 },
        angle: { min: 0, max: 360 },
        gravity: 0,
        fadeOut: true,
        scale: { start: 0.8, end: 0.1 }
    },
    
    // Magic explosion
    MAGIC_EXPLOSION: {
        particleCount: 20,
        lifetime: 1200,
        speed: { min: 80, max: 180 },
        angle: { min: 0, max: 360 },
        gravity: 0,
        fadeOut: true,
        scale: { start: 1.2, end: 0.2 }
    },
    
    // Heal sparkles (upward floating spiral)
    HEAL_SPARKLES: {
        particleCount: 15,
        lifetime: 1500,
        speed: { min: 40, max: 80 },
        gravity: -50,           // Float upward
        fadeOut: true,
        scale: { start: 0.5, end: 0.1 },
        pattern: 'spiral'
    },
    
    // Poison cloud (strip area with slow drift)
    POISON_CLOUD: {
        particleCount: 30,
        lifetime: 2000,
        speed: { min: 5, max: 15 },
        gravity: 0,
        fadeOut: true,
        scale: { start: 0.8, end: 1.5 },
        pattern: 'strip',
        stripWidth: 80,
        stripHeight: 40,
        direction: 0
    },
    
    // Weapon slash (directional cone)
    WEAPON_SLASH: {
        particleCount: 12,
        lifetime: 800,
        speed: { min: 100, max: 200 },
        gravity: 0,
        fadeOut: true,
        scale: { start: 1.0, end: 0.2 },
        pattern: 'directional',
        direction: 45,    // Default direction (can be overridden)
        spread: 60        // 60° cone
    },
    
    // Magic beam (tight directional)
    MAGIC_BEAM: {
        particleCount: 20,
        lifetime: 1000,
        speed: { min: 150, max: 250 },
        gravity: 0,
        fadeOut: true,
        scale: { start: 0.8, end: 0.1 },
        pattern: 'beam',
        direction: 0      // Direction to target
    },
    
    // Ring explosion (perfect circle)
    RING_EXPLOSION: {
        particleCount: 16,
        lifetime: 1200,
        speed: { min: 80, max: 120 },
        gravity: 0,
        fadeOut: true,
        scale: { start: 1.0, end: 0.3 },
        pattern: 'ring'
    },
    
    // Spiral vortex
    SPIRAL_VORTEX: {
        particleCount: 30,
        lifetime: 1500,
        speed: { min: 60, max: 100 },
        gravity: 0,
        fadeOut: true,
        scale: { start: 0.6, end: 0.1 },
        pattern: 'spiral'
    },
    
    // Blinking sparkles (stationary in strip area)
    BLINKING_SPARKLES: {
        particleCount: 20,
        lifetime: 2000,
        speed: { min: 0, max: 10 },  // Almost stationary
        gravity: 0,
        fadeOut: true,
        scale: { start: 0.5, end: 0.1 },
        pattern: 'strip',
        stripWidth: 100,
        stripHeight: 100,
        direction: 0
    }
};

/**
 * Get PAK loading configuration
 */
function getEffectPakLoading() {
    return EFFECT_PAK_LOADING;
}

/**
 * Get effect type definition by ID
 */
function getEffectTypeById(id) {
    for (const key in EFFECT_TYPES) {
        if (EFFECT_TYPES[key].id === id) {
            return EFFECT_TYPES[key];
        }
    }
    return null;
}

/**
 * Get effect type definition by name
 */
function getEffectTypeByName(name) {
    return EFFECT_TYPES[name] || null;
}

/**
 * Get all effect types by category
 */
function getEffectTypesByCategory(category) {
    const results = [];
    for (const key in EFFECT_TYPES) {
        if (EFFECT_TYPES[key].category === category) {
            results.push(EFFECT_TYPES[key]);
        }
    }
    return results;
}

/**
 * Get animation configuration by type
 */
function getEffectAnimation(animationType) {
    return EFFECT_ANIMATIONS[animationType] || EFFECT_ANIMATIONS.MAGIC_IMPACT;
}

/**
 * Get particle preset by name
 */
function getParticlePreset(presetName) {
    return PARTICLE_PRESETS[presetName] || PARTICLE_PRESETS.MAGIC_EXPLOSION;
}

// Export PARTICLE_PRESETS and getEffectPakLoading to window for testing/debugging
if (typeof window !== 'undefined') {
    window.PARTICLE_PRESETS = PARTICLE_PRESETS;
    window.getEffectPakLoading = getEffectPakLoading;
}

