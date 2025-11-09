/**
 * EquipmentsFrameMapper
 * Maps equipment direction and animation frame to the actual sprite frame index
 * Extracted from CharacterFrameMapper for equipment-specific frame calculations
 */
class EquipmentsFrameMapper {
    constructor() {
        this.frameWidthMap = {
            32: 4,
            64: 8,
            128: 16
        };
    }
    getMaterializedUnderwearFrame(direction, currentFrame, totalFrames) {
        const framesPerDirection = this.frameWidthMap[totalFrames];
        if (!framesPerDirection) {
            console.error(`Unknown hair sprite frame count: ${totalFrames}`);
            return 0;
        }
        return direction * framesPerDirection + currentFrame;
    }
    getMaterializedWeaponFrame(direction, currentFrame, totalFrames) {
        return currentFrame;
    }
    getMaterializedShieldFrame(direction, currentFrame, framesPerDir = 8) {
        return 0;
    }
    getMaterializedArmorFrame(direction, currentFrame, totalFrames) {
        const framesPerDirection = this.frameWidthMap[totalFrames];
        if (!framesPerDirection) {
            console.warn(`⚠️ Unknown armor frame count: ${totalFrames}. Expected 32, 64, or 128.`);
            return 0;
        }
        return direction * framesPerDirection + currentFrame;
    }
    getMaterializedHelmetFrame(direction, currentFrame, framesPerDir = 8) {
        return 0;
    }
    getMaterializedMantleFrame(direction, currentFrame, framesPerDir = 8) {
        return 0;
    }
    getMaterializedBootsFrame(direction, currentFrame, framesPerDir = 8) {
        return 0;
    }
    getMaterializedPantsFrame(direction, currentFrame, framesPerDir = 8) {
        return 0;
    }
    getMaterializedArmArmorFrame(direction, currentFrame, framesPerDir = 8) {
        return 0;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = EquipmentsFrameMapper;
}


