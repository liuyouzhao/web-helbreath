/**
 * AnimationController for Helbreath Web Client
 * Manages character animation states and pose transitions
 * Based on C++ DrawObject_On* functions
 */

class AnimationController {
    constructor() {
        // Pose mapping from C++ Game.cpp analysis
        // Each character has 15 poses × 8 directions = 120 sprite objects total
        this.POSE_MAP = {
            ATTACK_START_PEACE: 0,    // Attack frames 0-3 (no weapon)
            ATTACK_START_COMBAT: 1,   // Attack frames 0-3 (with weapon)
            WALK: 2,                  // Walking animation (assumed)
            MAGIC_RUN: 3,             // Magic casting / Running
            UNKNOWN_4: 4,             // Unknown
            PEACE_IDLE: 5,            // Standing idle (no weapon)
            COMBAT_IDLE_MELEE: 6,     // Standing idle (melee weapon)
            COMBAT_IDLE_BOW: 7,       // Standing idle (bow)
            UNKNOWN_8: 8,             // Unknown
            UNKNOWN_9: 9,             // Unknown
            ATTACK_CONTINUE: 10,      // Attack frames 4+ (swing)
            UNKNOWN_11: 11,           // Unknown
            UNKNOWN_12: 12,           // Unknown
            UNKNOWN_13: 13,           // Unknown
            UNKNOWN_14: 14            // Unknown
        };
        
        // Animation definitions
        this.ANIMATIONS = {
            idle: {
                poses: [5, 6, 7],  // Peace, combat melee, combat bow
                frames: 8,
                speed: 100,
                loop: true
            },
            attack: {
                poses: [0, 1, 10],  // Start (peace/combat) + continuation
                frames: 8,  // 4 + 4
                speed: 50,
                loop: false
            },
            magic: {
                poses: [3],
                frames: 8,
                speed: 80,
                loop: false
            },
            walk: {
                poses: [2],
                frames: 8,
                speed: 80,
                loop: true
            },
            run: {
                poses: [3],  // Same as magic?
                frames: 8,
                speed: 60,
                loop: true
            }
        };
    }
    
    /**
     * Get pose index for character's current state
     * @param {Character} character
     * @param {string} animation - 'idle', 'attack', 'magic', 'walk', 'run'
     * @returns {number} Pose index (0-14)
     */
    getPoseForAnimation(character, animation) {
        const hasWeapon = (character.appr2 & 0xF000) !== 0;
        const weaponType = (character.appr2 & 0x0FF0) >> 4;
        const isBow = (weaponType >= 40 && weaponType <= 59);
        
        switch(animation) {
            case 'idle':
                if (!hasWeapon) return this.POSE_MAP.PEACE_IDLE;
                else if (isBow) return this.POSE_MAP.COMBAT_IDLE_BOW;
                else return this.POSE_MAP.COMBAT_IDLE_MELEE;
                
            case 'attack':
                // Attack uses multiple poses - start with frame 0-3
                if (hasWeapon) return this.POSE_MAP.ATTACK_START_COMBAT;
                else return this.POSE_MAP.ATTACK_START_PEACE;
                
            case 'magic':
            case 'run':
                return this.POSE_MAP.MAGIC_RUN;
                
            case 'walk':
                return this.POSE_MAP.WALK;
                
            default:
                return this.POSE_MAP.PEACE_IDLE;
        }
    }
    
    /**
     * Get animation definition
     */
    getAnimation(name) {
        return this.ANIMATIONS[name] || this.ANIMATIONS.idle;
    }
}

// Export singleton
if (typeof window !== 'undefined') {
    window.ANIMATION_CONTROLLER = new AnimationController();
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = AnimationController;
}

