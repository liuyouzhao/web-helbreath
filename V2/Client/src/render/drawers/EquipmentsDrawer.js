/**
 * EquipmentsDrawer for Helbreath Web Client  
 * Renders character equipment only (underwear, armor, weapons, etc.)
 * Sprites managed by EQUIPMENTS_SPRITE_MANAGER
 */
class EquipmentsDrawer {
    constructor() {
        this.equipmentSystem = new EquipmentSystem();
        this.equipmentPakNames = new EquipmentPakNames();
        this.frameMapper = new EquipmentsFrameMapper();
    }
    
    getUnderwearSprite(character, pose) {
        const appr1 = character.appr1 || 0;
        const undiesStyle = appr1 & 0x000F;
        return EQUIPMENTS_SPRITE_MANAGER.getUnderwearSprite(
            character.gender,
            undiesStyle,
            pose
        );
    }
    
    getWeaponSprite(character, pose) {
        const appr2 = character.appr2 || 0;
        const weaponType = (appr2 & 0x0FF0) >> 4;
        if (weaponType === 0) return null;
        const weaponPose = this.mapCharacterPoseToWeaponPose(pose);
        if (weaponPose === -1) return null;
        return EQUIPMENTS_SPRITE_MANAGER.getWeaponSprite(character.gender, weaponType, weaponPose, character.direction);
    }
    
    getShieldSprite(character, pose) {
        const appr4 = character.appr4 || 0;
        const shieldType = (appr4 & 0x000F);
        if (shieldType === 0) return null;
        const shieldPose = this.mapCharacterPoseToWeaponPose(pose);
        if (shieldPose === -1) return null;
        return EQUIPMENTS_SPRITE_MANAGER.getShieldSprite(character.gender, shieldType, shieldPose);
    }
    
    mapCharacterPoseToWeaponPose(characterPose) {
        switch (characterPose) {
            case 0: return 0;
            case 1: return 1;
            case 2: return 2;
            case 3: return 3;
            case 4: return 6;
            case 5: return -1;
            case 6: return 4;
            case 7: return 4;
            case 8: return -1;
            case 9: return -1;
            case 10: return 5;
            case 11: return -1;
            default: return -1;
        }
    }
    
    getWeaponColor(character) {
        const apprColor = character.apprColor || 0;
        const colorIndex = (apprColor & 0xF0000000) >>> 28;
        if (colorIndex === 0) return null;
        return colorIndex;
    }
    
    getShieldColor(character) {
        const apprColor = character.apprColor || 0;
        const colorIndex = (apprColor >> 24) & 0x0F;
        if (colorIndex === 0) return null;
        return colorIndex;
    }
    
    renderUnderwear(ctx, x, y, character, animation, zIndex = 0) {
        const pose = animation.currentPose;
        const underwearSprite = this.getUnderwearSprite(character, pose);
        if (!underwearSprite) return;
        const frame = animation.getCurrentFrame();
        const underwearFrame = this.frameMapper.getMaterializedUnderwearFrame(
            character.direction,
            frame,
            underwearSprite.totalFrames
        );
        underwearSprite.draw(ctx, x, y, underwearFrame, { zIndex });
    }
    
    renderWeapon(ctx, x, y, character, animation, zIndex = 0) {
        const pose = animation.currentPose;
        const weaponSprite = this.getWeaponSprite(character, pose);
        if (!weaponSprite) return;
        const weaponColor = this.getWeaponColor(character);
        const frame = animation.getCurrentFrame();
        const weaponFrame = this.frameMapper.getMaterializedWeaponFrame(character.direction, frame, weaponSprite.totalFrames);
        const options = weaponColor ? 
            { tint: ColorMapper.WEAPON_COLOR_OFFSETS[weaponColor], zIndex, renderShadow: true } : 
            { zIndex, renderShadow: true };
        weaponSprite.draw(ctx, x, y, weaponFrame, options);
    }
    
    renderWeaponAfterImage(ctx, x, y, character, animation, zIndex = 0) {
        const pose = animation.currentPose;
        if (pose !== 6) return;
        const weaponSprite = this.getWeaponSprite(character, pose);
        if (!weaponSprite) return;
        const currentFrame = animation.getCurrentFrame();
        if (currentFrame < 2 || currentFrame > 4) return;
        const afterImageFrame = Math.max(0, 1);
        const weaponFrame = this.frameMapper.getMaterializedWeaponFrame(
            character.direction, 
            afterImageFrame, 
            weaponSprite.totalFrames
        );
        const weaponColor = this.getWeaponColor(character);
        const options = weaponColor ? 
            { tint: ColorMapper.WEAPON_COLOR_OFFSETS[weaponColor], zIndex: zIndex - 1, opacity: 0.2, renderShadow: false } : 
            { zIndex: zIndex - 1, opacity: 0.2, renderShadow: false };
        weaponSprite.draw(ctx, x, y, weaponFrame, options);
    }
    
    renderShield(ctx, x, y, character, animation, zIndex = 0) {
        const pose = animation.currentPose;
        const shieldSprite = this.getShieldSprite(character, pose);
        if (!shieldSprite) return;
        const shieldColor = this.getShieldColor(character);
        const currentFrame = animation.getCurrentFrame();
        const shieldFrame = this.frameMapper.getMaterializedArmorFrame(
            character.direction,
            currentFrame,
            shieldSprite.totalFrames
        );
        const options = shieldColor ? 
            { tint: ColorMapper.EQUIPMENT_COLOR_OFFSETS[shieldColor], zIndex, renderShadow: true } : 
            { zIndex, renderShadow: true };
        shieldSprite.draw(ctx, x, y, shieldFrame, options);
    }
    
    renderArmor(ctx, x, y, character, pose, category, animation, zIndex = 0) {
        const armorId = this.getArmorIdFromCharacter(character, category);
        if (!armorId) return;
        const armorSprite = EQUIPMENTS_SPRITE_MANAGER.getArmorSprite(character.gender, category, armorId, pose);
        if (!armorSprite) return;
        const currentFrame = animation.getCurrentFrame();
        const armorFrame = this.frameMapper.getMaterializedArmorFrame(
            character.direction,
            currentFrame,
            armorSprite.totalFrames
        );
        const armorColorIndex = this.getArmorColorIndex(character, category);
        const renderShadow = (category === 'mantle');
        const options = armorColorIndex ? 
            { tint: ColorMapper.EQUIPMENT_COLOR_OFFSETS[armorColorIndex], zIndex, renderShadow } : 
            { zIndex, renderShadow };
        armorSprite.draw(ctx, x, y, armorFrame, options);
    }
    
    getArmorIdFromCharacter(character, category) {
        const appr3 = character.appr3 || 0;
        const appr4 = character.appr4 || 0;
        let armorId = 0;
        switch (category) {
            case 'helmet': armorId = (appr3 & 0x00F0) >> 4; break;
            case 'body': armorId = (appr3 & 0xF000) >> 12; break;
            case 'legs': armorId = (appr3 & 0x0F00) >> 8; break;
            case 'boots': armorId = (appr4 & 0xF000) >> 12; break;
            case 'mantle': armorId = (appr4 & 0x0F00) >> 8; break;
            case 'shirt': armorId = (appr3 & 0x000F); break;
            default: return null;
        }
        return armorId === 0 ? null : armorId;
    }
    
    getArmorColorIndex(character, category) {
        const apprColor = character.apprColor || 0;
        let colorIndex = 0;
        switch (category) {
            case 'helmet': colorIndex = (apprColor) & 0x0F; break;
            case 'boots': colorIndex = (apprColor >> 4) & 0x0F; break;
            case 'legs': colorIndex = (apprColor >> 8) & 0x0F; break;
            case 'shirt': colorIndex = (apprColor >> 12) & 0x0F; break;
            case 'mantle': colorIndex = (apprColor >> 16) & 0x0F; break;
            case 'body': colorIndex = (apprColor >> 20) & 0x0F; break;
            default: return null;
        }
        if (colorIndex === 0) return null;
        return colorIndex;
    }
}

if (typeof window !== 'undefined') {
    window.EquipmentsDrawer = EquipmentsDrawer;
    window.EquipmentsRenderer = EquipmentsDrawer;
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EquipmentsDrawer;
    module.exports.EquipmentsDrawer = EquipmentsDrawer;
    module.exports.EquipmentsRenderer = EquipmentsDrawer;
}


