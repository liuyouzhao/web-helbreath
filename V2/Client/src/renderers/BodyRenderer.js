/**
 * BodyRenderer for Helbreath Web Client  
 * Renders character body and hair only (no equipment)
 * Sprites managed by CHARACTER_SPRITE_MANAGER
 */
class BodyRenderer {
    constructor() {
        // Systems for rendering calculations (no sprite loading)
        this.equipmentSystem = new EquipmentSystem();
        this.colorMapper = new ColorMapper();
        this.equipmentPakNames = new EquipmentPakNames();
        this.frameMapper = new BodyFrameMapper();
        
        // Mantle drawing order per direction (C++ _cMantleDrawingOrder line 20)
        this.mantleDrawOrder = [1, 1, 1, 0, 0, 0, 2, 2];
    }
    
    getBodySprite(character, pose, direction) {
        return CHARACTER_SPRITE_MANAGER.getBodySprite(
            character.gender,
            character.skin,
            pose,
            direction
        );
    }

    getHairSprite(character, pose) {
        const appr1 = character.appr1 || 0;
        const hairStyle = (appr1 >> 8) & 0xFF;
        return CHARACTER_SPRITE_MANAGER.getHairSprite(
            character.gender,  // ✅ gender first
            hairStyle,         // ✅ hairStyle second (0-7)
            pose              // ✅ pose third (0-11)
        );
    }
    
    /**
     * Render complete character
     * Simplified - renders body and hair only (equipment TODO)
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {Character} character - Character object
     * @param {BodyAnimation} animation - Animation state object
     * @param {number} scale - Rendering scale (default 1.0)
     * @param {number} zIndex - Z-index for draw order (default 0)
     */
    render(ctx, x, y, character, animation, scale = 1.0, zIndex = 0) {
        const bodySprite = this.getBodySprite(character, animation.currentPose, character.direction);
        const hairSprite = this.getHairSprite(character, animation.currentPose);
        
        if (!bodySprite) {
            console.error(`❌ Body sprite not found for ${character.gender}/${character.skin}/pose${animation.currentPose}/dir${character.direction}`);
            console.error(`   Ensure CHARACTER_SPRITE_MANAGER.loadAll() has been called at startup!`);
            return false;
        }
        
        // Get the animation frame
        const frame = animation.getCurrentFrame();
        
        // Draw body sprite with z-index and shadow
        bodySprite.draw(ctx, x, y, this.frameMapper.getMaterializedBodyFrame(character.direction, frame, bodySprite.totalFrames), 
            { zIndex, renderShadow: true });
        
        // Get hair color from appr1 (bits 4-7) - Game.cpp line 8818: ((_tmp_sAppr1 & 0x00F0) >> 4)
        const hairColor = ((character.appr1) & 0x00F0) >> 4;
        hairSprite.draw(ctx, x, y, 
            this.frameMapper.getMaterializedHairFrame(character.direction, frame, hairSprite.totalFrames), 
            { tint: ColorMapper.HAIR_COLOR_OFFSETS[hairColor], zIndex, renderShadow: false });
        
        return true;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = BodyRenderer;
}
