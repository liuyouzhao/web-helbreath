/**
 * BodyFrameMapper
 * Maps character direction and animation frame to the actual sprite frame index.
 * 
 * Provides specialized frame mapping methods for different equipment types.
 * Each equipment type may have different frame calculation formulas.
 * 
 * @example
 * const mapper = new BodyFrameMapper();
 * 
 * // Body frame (returns currentFrame directly)
 * const bodyFrame = mapper.getMaterializedBodyFrame(direction, currentFrame);
 * 
 * // Hair frame (auto-detects from total frames: 32, 64, or 128)
 * const hairFrame = mapper.getMaterializedHairFrame(direction, currentFrame, totalFrames);
 * 
 * // Weapon frame (special: no direction multiplier!)
 * const weaponFrame = mapper.getMaterializedWeaponFrame(currentFrame);
 */
class BodyFrameMapper {
    constructor() {
        // Frame width mapping: totalFrames -> framesPerDirection
        this.frameWidthMap = {
            32: 4,    // 32 frames = 8 dir × 4 frames/dir (damaged pose)
            64: 8,    // 64 frames = 8 dir × 8 frames/dir (idle poses)
            128: 16   // 128 frames = 8 dir × 16 frames/dir (casting pose)
        };
    }
    
    // ============================================================================
    // SPECIALIZED EQUIPMENT FRAME MAPPING METHODS
    // Based on C++ DrawObject code and CharacterRenderer.js equipment rendering
    // ============================================================================
    
    /**
     * Get materialized frame for BODY sprites
     * Body sprites use standard frame mapping: (direction - 1) * framesPerDir + currentFrame
     * 
     * @param {number} direction - Character direction (0-7 or 1-8)
     * @param {number} currentFrame - Animation frame (0-based)
     * @param {number} framesPerDir - Frames per direction (4, 8, or 16). Defaults to 8.
     * @returns {number} - Real sprite frame index
     */
    getMaterializedBodyFrame(direction, currentFrame, framesPerDir = 8) {
        return currentFrame;
    }
    
    /**
     * Get materialized frame for HAIR sprites
     * Hair sprites have varying total frames (32, 64, or 128)
     * C++ reference: lines 10555, 8817
     * CharacterRenderer.js: lines 770-786
     * 
     * Frame calculation:
     * - 32 frames = 8 dir × 4 frames/dir (damaged pose)
     * - 64 frames = 8 dir × 8 frames/dir (idle poses)
     * - 128 frames = 8 dir × 16 frames/dir (casting pose)
     * 
     * @param {number} direction - Character direction (0-7 or 1-8)
     * @param {number} currentFrame - Animation frame (0-based)
     * @param {number} totalFrames - Total frames in hair sprite (32, 64, or 128)
     * @returns {number} - Real sprite frame index
     */
    getMaterializedHairFrame(direction, currentFrame, totalFrames) {
        const framesPerDirection = this.frameWidthMap[totalFrames];
        
        if (!framesPerDirection) {
            console.error(`Unknown hair sprite frame count: ${totalFrames}`);
            return 0;
        }
        
        return direction * framesPerDirection + currentFrame;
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
    getMaterializedUnderwearFrame(direction, currentFrame) {
        // TODO: Implement
        return 0;
    }
    
    /**
     * Get materialized frame for WEAPON sprites
     * Weapons use ONLY currentFrame (no direction multiplier!)
     * C++ reference: line 8742
     * CharacterRenderer.js: line 920: weaponSprite.draw(ctx, x, y, _tmp_cFrame, ...)
     * 
     * @param {number} currentFrame - Animation frame (0-based)
     * @returns {number} - Real sprite frame index (same as currentFrame)
     */
    getMaterializedWeaponFrame(currentFrame) {
        // TODO: Implement
        return 0;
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
     * Get materialized frame for BODY ARMOR sprites
     * Body armor uses standard equipment frame mapping
     * C++ reference: line 8846
     * 
     * @param {number} direction - Character direction (0-7 or 1-8)
     * @param {number} currentFrame - Animation frame (0-based)
     * @param {number} framesPerDir - Frames per direction (4, 8, or 16). Defaults to 8.
     * @returns {number} - Real sprite frame index
     */
    getMaterializedArmorFrame(direction, currentFrame, framesPerDir = 8) {
        // TODO: Implement
        return 0;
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
    module.exports = BodyFrameMapper;
}


