/**
 * EquipmentsFrameMapper
 * Maps equipment direction and animation frame to the actual sprite frame index
 * Extracted from CharacterFrameMapper for equipment-specific frame calculations
 */

class EquipmentsFrameMapper {
    constructor() {
        // Frame width mapping: totalFrames -> framesPerDirection
        this.frameWidthMap = {
            32: 4,    // 32 frames = 8 dir × 4 frames/dir (damaged pose)
            64: 8,    // 64 frames = 8 dir × 8 frames/dir (idle poses)
            128: 16   // 128 frames = 8 dir × 16 frames/dir (casting pose)
        };
    }
    /**
     * Get materialized frame for UNDERWEAR sprites
     * Underwear always uses 4 frames per direction
     * C++ reference: line 10551: (_tmp_cDir-1) * 4 + cFrame
     * 
     * @param {number} direction - Character direction (0-7 or 1-8)
     * @param {number} currentFrame - Animation frame (0-based)
     * @returns {number} - Real sprite frame index
     */
    getMaterializedUnderwearFrame(direction, currentFrame, totalFrames) {
        const framesPerDirection = this.frameWidthMap[totalFrames];
        
        if (!framesPerDirection) {
            console.error(`Unknown hair sprite frame count: ${totalFrames}`);
            return 0;
        }
        
        return direction * framesPerDirection + currentFrame;
    }
    
    /**
     * Get materialized frame for WEAPON sprites
     * Weapon sprites contain 8 animation frames for one specific direction
     * C++ reference: line 8744: PutSpriteFast(sX, sY, _tmp_cFrame, dwTime)
     * 
     * Ground truth:
     * - Each sprite = one weapon type + one pose + one direction
     * - Contains 8 animation frames (weapon swing/movement)
     * 
     * @param {number} direction - Character direction (ignored, sprite already selected by direction)
     * @param {number} currentFrame - Animation frame (0-7)
     * @param {number} totalFrames - Total frames in sprite (should be 8)
     * @returns {number} - Real sprite frame index (same as currentFrame)
     */
    getMaterializedWeaponFrame(direction, currentFrame, totalFrames) {
        // Weapons: frame index = animation frame only
        // The sprite is already selected by weaponType + pose + direction
        return currentFrame;
    }
    
    /**
     * Get materialized frame for SHIELD sprites
     * Shield uses standard equipment frame mapping
     * C++ reference: line 8867
     * 
     * @param {number} direction - Character direction (0-7 or 1-8)
     * @param {number} currentFrame - Animation frame (0-based)
     * @param {number} framesPerDir - Frames per direction (4, 8, or 16). Defaults to 8.
     * @returns {number} - Real sprite frame index
     */
    getMaterializedShieldFrame(direction, currentFrame, framesPerDir = 8) {
        // TODO: Implement
        return 0;
    }
    
    /**
     * Get materialized frame for armor sprites (body, helmet, mantle, legs, boots)
     * Armor structure: Same as body/hair - 8 directions × N animation frames per direction
     * totalFrames can be 32 (4 frames/dir), 64 (8 frames/dir), or 128 (16 frames/dir)
     * 
     * @param {number} direction - Character direction (0-7)
     * @param {number} currentFrame - Current animation frame (0-N)
     * @param {number} totalFrames - Total frames in sprite (32, 64, or 128)
     * @returns {number} - Actual frame index to render
     */
    getMaterializedArmorFrame(direction, currentFrame, totalFrames) {
        const framesPerDirection = this.frameWidthMap[totalFrames];
        
        if (!framesPerDirection) {
            console.warn(`⚠️ Unknown armor frame count: ${totalFrames}. Expected 32, 64, or 128.`);
            return 0;
        }
        
        // Same calculation as underwear/body/hair
        // Frame = direction * framesPerDirection + currentAnimationFrame
        return direction * framesPerDirection + currentFrame;
    }
    
    /**
     * Get materialized frame for HELMET/HELM sprites
     * Helmet uses standard equipment frame mapping
     * C++ reference: line 8852
     * 
     * @param {number} direction - Character direction (0-7 or 1-8)
     * @param {number} currentFrame - Animation frame (0-based)
     * @param {number} framesPerDir - Frames per direction (4, 8, or 16). Defaults to 8.
     * @returns {number} - Real sprite frame index
     */
    getMaterializedHelmetFrame(direction, currentFrame, framesPerDir = 8) {
        // TODO: Implement
        return 0;
    }
    
    /**
     * Get materialized frame for MANTLE sprites
     * Mantle uses standard equipment frame mapping
     * C++ reference: lines 8809, 8858, 8884 (different draw orders)
     * 
     * @param {number} direction - Character direction (0-7 or 1-8)
     * @param {number} currentFrame - Animation frame (0-based)
     * @param {number} framesPerDir - Frames per direction (4, 8, or 16). Defaults to 8.
     * @returns {number} - Real sprite frame index
     */
    getMaterializedMantleFrame(direction, currentFrame, framesPerDir = 8) {
        // TODO: Implement
        return 0;
    }
    
    /**
     * Get materialized frame for BOOTS sprites
     * Boots use standard equipment frame mapping
     * C++ reference: lines 8822, 8840
     * 
     * @param {number} direction - Character direction (0-7 or 1-8)
     * @param {number} currentFrame - Animation frame (0-based)
     * @param {number} framesPerDir - Frames per direction (4, 8, or 16). Defaults to 8.
     * @returns {number} - Real sprite frame index
     */
    getMaterializedBootsFrame(direction, currentFrame, framesPerDir = 8) {
        // TODO: Implement
        return 0;
    }
    
    /**
     * Get materialized frame for PANTS sprites
     * Pants use standard equipment frame mapping
     * C++ reference: line 8828
     * 
     * @param {number} direction - Character direction (0-7 or 1-8)
     * @param {number} currentFrame - Animation frame (0-based)
     * @param {number} framesPerDir - Frames per direction (4, 8, or 16). Defaults to 8.
     * @returns {number} - Real sprite frame index
     */
    getMaterializedPantsFrame(direction, currentFrame, framesPerDir = 8) {
        // TODO: Implement
        return 0;
    }
    
    /**
     * Get materialized frame for ARM ARMOR sprites
     * Arm armor uses standard equipment frame mapping
     * C++ reference: line 8834
     * 
     * @param {number} direction - Character direction (0-7 or 1-8)
     * @param {number} currentFrame - Animation frame (0-based)
     * @param {number} framesPerDir - Frames per direction (4, 8, or 16). Defaults to 8.
     * @returns {number} - Real sprite frame index
     */
    getMaterializedArmArmorFrame(direction, currentFrame, framesPerDir = 8) {
        // TODO: Implement
        return 0;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EquipmentsFrameMapper;
}

