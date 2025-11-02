/**
 * EquipmentsRenderer for Helbreath Web Client  
 * Renders character equipment only (underwear, armor, weapons, etc.)
 * Sprites managed by EQUIPMENTS_SPRITE_MANAGER
 */

class EquipmentsRenderer {
    constructor() {
        // Systems for rendering calculations (no sprite loading)
        this.equipmentSystem = new EquipmentSystem();
        this.colorMapper = new ColorMapper();
        this.equipmentPakNames = new EquipmentPakNames();
        this.frameMapper = new EquipmentsFrameMapper();
    }
    
    /**
     * Get underwear sprite for character
     * @param {Character} character
     * @param {number} pose - Pose index
     * @returns {Sprite|null} - Sprite containing all 8 directions as frames
     */
    getUnderwearSprite(character, pose) {
        const appr1 = character.appr1 || 0;
        const undiesStyle = appr1 & 0x000F;
        return EQUIPMENTS_SPRITE_MANAGER.getUnderwearSprite(
            character.gender,
            undiesStyle,
            pose
        );
    }
    
    /**
     * Get weapon sprite for character
     * @param {Character} character
     * @param {number} pose - Current pose (from animation)
     * @returns {Sprite|null} - Sprite containing 8 animation frames for this direction
     */
    getWeaponSprite(character, pose) {
        const appr2 = character.appr2 || 0;
        
        // Extract weapon type from bits 4-11 (Game.cpp line 8599-8601)
        const weaponType = (appr2 & 0x0FF0) >> 4;
        
        if (weaponType === 0) {
            return null;  // No weapon type set
        }
        
        // Map character pose (0-11) to weapon pose (0-6)
        const weaponPose = this.mapCharacterPoseToWeaponPose(pose);
        if (weaponPose === -1) {
            return null;  // This character pose doesn't use weapons
        }
        
        return EQUIPMENTS_SPRITE_MANAGER.getWeaponSprite(character.gender, weaponType, weaponPose, character.direction);
    }
    
    /**
     * Map character pose to weapon pose
     * Weapons only support 7 poses (not all 12 character poses)
     * @param {number} characterPose - Character pose (0-11)
     * @returns {number} - Weapon pose (0-6) or -1 if no weapon for this pose
     */
    mapCharacterPoseToWeaponPose(characterPose) {
        // Ground truth weapon pose mapping:
        // 0: idle peaceful
        // 1: idle violent  
        // 2: walk peaceful
        // 3: walk violent
        // 4: attack violent
        // 5: being hit (damaged)
        // 6: running
        
        switch (characterPose) {
            case 0: return 0;  // Idle peaceful → weapon pose 0
            case 1: return 1;  // Idle violent → weapon pose 1
            case 2: return 2;  // Walk peaceful → weapon pose 2
            case 3: return 3;  // Walk violent → weapon pose 3
            case 4: return 6;  // Run → weapon pose 6
            case 5: return -1; // Attack peaceful → no weapon (swords only have violent attack)
            case 6: return 4;  // Attack violent → weapon pose 4
            case 7: return 4;  // Bow shooting → weapon pose 4 (attack - bow sprite loaded based on weaponType)
            case 8: return -1; // Casting magic → no weapon
            case 9: return -1; // Getting items → no weapon
            case 10: return 5; // Being damaged → weapon pose 5
            case 11: return -1; // Dying → no weapon
            default: return -1;
        }
    }
    
    /**
     * Get weapon color from appr-color
     * @param {Character} character
     * @returns {Object|null} - RGB offset {r, g, b} or null if no color
     */
    getWeaponColor(character) {
        const apprColor = character.apprColor || 0;
        
        // Weapon color from bits 28-31 (Game.cpp line 8550)
        const colorIndex = (apprColor & 0xF0000000) >>> 28;
        
        if (colorIndex === 0) {
            return null;  // No color tint
        }
        
        return this.colorMapper.getEquipmentColorRGB(colorIndex);
    }
    
    /**
     * Render underwear layer
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x
     * @param {number} y
     * @param {Character} character
     * @param {EquipmentsAnimation} animation
     */
    renderUnderwear(ctx, x, y, character, animation) {
        const pose = animation.currentPose;
        const underwearSprite = this.getUnderwearSprite(character, pose);
        if (!underwearSprite) return;
        
        const frame = animation.getCurrentFrame();
        const underwearFrame = this.frameMapper.getMaterializedUnderwearFrame(
            character.direction,
            frame,
            underwearSprite.totalFrames
        );
        underwearSprite.draw(ctx, x, y, underwearFrame);
    }
    
    /**
     * Render weapon
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x
     * @param {number} y
     * @param {Character} character
     * @param {number} frame - Animation frame
     */
    renderWeapon(ctx, x, y, character, animation) {
        const pose = animation.currentPose;
        const weaponSprite = this.getWeaponSprite(character, pose);
        if (!weaponSprite) return;
        
        const weaponColor = this.getWeaponColor(character);
        const frame = animation.getCurrentFrame();
        const weaponFrame = this.frameMapper.getMaterializedWeaponFrame(character.direction, frame, weaponSprite.totalFrames);
        
        // Draw weapon with optional color tint
        const options = weaponColor ? { tint: weaponColor } : {};
        weaponSprite.draw(ctx, x, y, weaponFrame, options);
    }
    
    /**
     * Render armor piece
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x
     * @param {number} y
     * @param {Character} character
     * @param {number} pose - Current pose
     * @param {string} category - Armor category ('body', 'helmet', 'mantle', 'legs', 'boots')
     */
    renderArmor(ctx, x, y, character, pose, category, animation) {
        const armorId = this.getArmorIdFromCharacter(character, category);
        if (!armorId) return;
        
        const armorSprite = EQUIPMENTS_SPRITE_MANAGER.getArmorSprite(character.gender, category, armorId, pose);
        if (!armorSprite) {
            console.warn(`⚠️ Armor sprite not found: gender=${character.gender}, category=${category}, id=${armorId}, pose=${pose}`);
            return;
        }
        
        // Armor sprites are structured like body/hair sprites:
        // One sprite per pose, containing all 8 directions × N animation frames
        // Frame calculation: direction * framesPerDirection + currentAnimationFrame
        const currentFrame = animation.getCurrentFrame();
        const armorFrame = this.frameMapper.getMaterializedArmorFrame(
            character.direction,
            currentFrame,
            armorSprite.totalFrames
        );
        
        // Get armor color if applicable
        const armorColor = this.getArmorColor(character, category);
        const options = armorColor ? { tint: armorColor } : {};
        
        armorSprite.draw(ctx, x, y, armorFrame, options);
    }
    
    /**
     * Get armor ID from character based on category
     * From Game.cpp lines 8586-8598:
     * appr3:
     *   - Bits 0-3 (0x000F): Shirt/Under-Armor (Hauberks/Berks)
     *   - Bits 4-7 (0x00F0) >> 4: Helmet
     *   - Bits 8-11 (0x0F00) >> 8: Pants/Leggings
     *   - Bits 12-15 (0xF000) >> 12: Body Armor
     * appr4:
     *   - Bits 8-11 (0x0F00) >> 8: Mantle
     *   - Bits 12-15 (0xF000) >> 12: Boots
     * 
     * @param {Character} character
     * @param {string} category - 'body', 'helmet', 'mantle', 'legs', 'boots', 'shirt'
     * @returns {number|null} - Armor ID or null
     */
    getArmorIdFromCharacter(character, category) {
        const appr3 = character.appr3 || 0;
        const appr4 = character.appr4 || 0;
        
        let armorId = 0;
        
        switch (category) {
            case 'helmet':
                armorId = (appr3 & 0x00F0) >> 4;  // Bits 4-7
                break;
            case 'body':
                armorId = (appr3 & 0xF000) >> 12;  // Bits 12-15
                break;
            case 'legs':
                armorId = (appr3 & 0x0F00) >> 8;  // Bits 8-11
                break;
            case 'boots':
                armorId = (appr4 & 0xF000) >> 12;  // Bits 12-15
                break;
            case 'mantle':
                armorId = (appr4 & 0x0F00) >> 8;  // Bits 8-11
                break;
            case 'shirt':  // Under-armor (Hauberks/Berks/Shirts)
                armorId = (appr3 & 0x000F);  // Bits 0-3
                break;
            default:
                return null;
        }
        
        return armorId === 0 ? null : armorId;
    }
    
    /**
     * Get armor color from character
     * @param {Character} character
     * @param {string} category - Armor category
     * @returns {Object|null} - RGB offset or null
     */
    getArmorColor(character, category) {
        // TODO: Implement armor color system
        // Armor colors are stored in apprColor similar to weapons
        return null;
    }
}


// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EquipmentsRenderer;
}

