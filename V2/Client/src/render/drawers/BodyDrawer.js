/**
 * BodyDrawer for Helbreath Web Client  
 * Renders character body and hair only (no equipment)
 * Sprites managed by CHARACTER_SPRITE_MANAGER
 */
class BodyDrawer {
    constructor() {
        this.equipmentSystem = new EquipmentSystem();
        this.colorMapper = new ColorMapper();
        this.equipmentPakNames = new EquipmentPakNames();
        this.frameMapper = new BodyFrameMapper();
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
            character.gender,
            hairStyle,
            pose
        );
    }
    
    render(ctx, x, y, character, animation, scale = 1.0, zIndex = 0) {
        const bodySprite = this.getBodySprite(character, animation.currentPose, character.direction);
        const hairSprite = this.getHairSprite(character, animation.currentPose);
        if (!bodySprite) {
            console.error(`❌ Body sprite not found for ${character.gender}/${character.skin}/pose${animation.currentPose}/dir${character.direction}`);
            console.error(`   Ensure CHARACTER_SPRITE_MANAGER.loadAll() has been called at startup!`);
            return false;
        }
        const frame = animation.getCurrentFrame();
        bodySprite.draw(ctx, x, y, this.frameMapper.getMaterializedBodyFrame(character.direction, frame, bodySprite.totalFrames), 
            { zIndex, renderShadow: true });
        const hairColor = ((character.appr1) & 0x00F0) >> 4;
        hairSprite.draw(ctx, x, y, 
            this.frameMapper.getMaterializedHairFrame(character.direction, frame, hairSprite.totalFrames), 
            { tint: ColorMapper.HAIR_COLOR_OFFSETS[hairColor], zIndex, renderShadow: false });
        return true;
    }
}

if (typeof window !== 'undefined') {
    window.BodyDrawer = BodyDrawer;
    window.BodyRenderer = BodyDrawer;
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = BodyDrawer;
    module.exports.BodyDrawer = BodyDrawer;
    module.exports.BodyRenderer = BodyDrawer;
}


