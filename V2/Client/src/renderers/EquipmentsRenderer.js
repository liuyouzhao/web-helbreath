/**
 * EquipmentsRenderer for Helbreath Web Client  
 * Renders character equipment only (underwear, armor, weapons, etc.)
 * Sprites managed by EQUIPMENTS_SPRITE_MANAGER
 */

class EquipmentsRenderer {
    constructor() {
        // Systems for rendering calculations (no sprite loading)
        this.equipmentSystem = new EquipmentSystem();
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
     * Get shield sprite for character
     * @param {Character} character
     * @param {number} pose - Current pose (from animation)
     * @returns {Sprite|null} - Shield sprite
     */
    getShieldSprite(character, pose) {
        const appr4 = character.appr4 || 0;
        
        // Extract shield type from bits 0-3 of appr4 (Game.cpp line 8608-8609)
        const shieldType = (appr4 & 0x000F);
        
        if (shieldType === 0) {
            return null;  // No shield equipped
        }
        
        // Map character pose (0-11) to shield pose (0-6)
        const shieldPose = this.mapCharacterPoseToWeaponPose(pose);  // Shields use same pose mapping as weapons
        if (shieldPose === -1) {
            return null;  // This character pose doesn't use shields
        }
        
        return EQUIPMENTS_SPRITE_MANAGER.getShieldSprite(character.gender, shieldType, shieldPose);
    }
    
    /**
     * Map character pose to weapon/shield pose
     * Weapons and shields only support 7 poses (not all 12 character poses)
     * @param {number} characterPose - Character pose (0-11)
     * @returns {number} - Weapon/shield pose (0-6) or -1 if no weapon/shield for this pose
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
        
        return colorIndex;
    }
    
    /**
     * Get shield color from appr-color
     * @param {Character} character
     * @returns {Object|null} - RGB offset {r, g, b} or null if no color
     */
    getShieldColor(character) {
        const apprColor = character.apprColor || 0;
        
        // Shield color from bits 24-27 (Game.cpp line 8550)
        const colorIndex = (apprColor >> 24) & 0x0F;
        
        if (colorIndex === 0) {
            return null;  // No color tint
        }
        
        return colorIndex;
    }
    
    /**
     * Render underwear layer
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x
     * @param {number} y
     * @param {Character} character
     * @param {EquipmentsAnimation} animation
     */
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
    
    /**
     * Render weapon
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x
     * @param {number} y
     * @param {Character} character
     * @param {number} frame - Animation frame
     */
    renderWeapon(ctx, x, y, character, animation, zIndex = 0) {
        const pose = animation.currentPose;
        const weaponSprite = this.getWeaponSprite(character, pose);
        if (!weaponSprite) return;
        
        const weaponColor = this.getWeaponColor(character);
        const frame = animation.getCurrentFrame();
        const weaponFrame = this.frameMapper.getMaterializedWeaponFrame(character.direction, frame, weaponSprite.totalFrames);
        
        // Draw weapon with optional color tint, zIndex, and shadow
        const options = weaponColor ? 
            { tint: ColorMapper.WEAPON_COLOR_OFFSETS[weaponColor], zIndex, renderShadow: true } : 
            { zIndex, renderShadow: true };
        weaponSprite.draw(ctx, x, y, weaponFrame, options);
    }
    
    /**
     * Render weapon afterimage effect (Combat Attack only)
     * Creates a trailing afterimage during the middle frames of combat attack animation
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x
     * @param {number} y
     * @param {Character} character
     * @param {EquipmentsAnimation} animation - Animation state
     * @param {number} zIndex - Z-index for layering
     */
    renderWeaponAfterImage(ctx, x, y, character, animation, zIndex = 0) {
        const pose = animation.currentPose;
        
        // Only render afterimage during Combat Attack (pose 6)
        if (pose !== 6) return;
        
        const weaponSprite = this.getWeaponSprite(character, pose);
        if (!weaponSprite) return;
        
        const currentFrame = animation.getCurrentFrame();
        
        // Render afterimage only during middle frames (frames 2, 3, 4 of the attack)
        // This creates the effect during the swing motion
        if (currentFrame < 2 || currentFrame > 4) return;
        
        // Use the previous frame (frame - 1) for the afterimage
        const afterImageFrame = Math.max(0, 1);
        const weaponFrame = this.frameMapper.getMaterializedWeaponFrame(
            character.direction, 
            afterImageFrame, 
            weaponSprite.totalFrames
        );
        
        const weaponColor = this.getWeaponColor(character);
        
        // Draw afterimage with reduced opacity (0.5) and no shadow for ghostly effect
        const options = weaponColor ? 
            { tint: ColorMapper.WEAPON_COLOR_OFFSETS[weaponColor], zIndex: zIndex - 1, opacity: 0.5, renderShadow: false } : 
            { zIndex: zIndex - 1, opacity: 0.5, renderShadow: false };
        
        weaponSprite.draw(ctx, x, y, weaponFrame, options);
    }
    
    /**
     * Render shield
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x
     * @param {number} y
     * @param {Character} character
     * @param {EquipmentsAnimation} animation - Animation state
     * @param {number} zIndex - Z-index for layering
     */
    renderShield(ctx, x, y, character, animation, zIndex = 0) {
        const pose = animation.currentPose;
        const shieldSprite = this.getShieldSprite(character, pose);
        if (!shieldSprite) {
            return;
        }
        
        const shieldColor = this.getShieldColor(character);
        const currentFrame = animation.getCurrentFrame();
        
        // Shields are structured like armor: 8 directions × N animation frames per direction
        // Shield frame structure per pose:
        // - Poses 0-4: 8 directions × 8 animation frames = 64 total frames
        // - Pose 5 (being hit): 8 directions × 4 animation frames = 32 total frames
        // - Pose 6 (running): 8 directions × 8 animation frames = 64 total frames
        const shieldPose = this.mapCharacterPoseToWeaponPose(pose);
        
        // Calculate frames per direction based on pose
        let framesPerDirection;
        if (shieldPose === 5) {
            framesPerDirection = 4;  // Being hit has only 4 animation frames
        } else {
            framesPerDirection = 8;  // All other poses have 8 animation frames
        }
        
        // Calculate shield frame: direction * framesPerDirection + currentAnimationFrame
        const shieldFrame = this.frameMapper.getMaterializedArmorFrame(
            character.direction,
            currentFrame,
            shieldSprite.totalFrames
        );
        
        // Draw shield with optional color tint, zIndex, and shadow
        const options = shieldColor ? 
            { tint: ColorMapper.EQUIPMENT_COLOR_OFFSETS[shieldColor], zIndex, renderShadow: true } : 
            { zIndex, renderShadow: true };
        
        shieldSprite.draw(ctx, x, y, shieldFrame, options);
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
    renderArmor(ctx, x, y, character, pose, category, animation, zIndex = 0) {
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
        const armorColorIndex = this.getArmorColorIndex(character, category);
        
        // Only render shadow for mantle
        const renderShadow = (category === 'mantle');
        
        const options = armorColorIndex ? 
            { tint: ColorMapper.EQUIPMENT_COLOR_OFFSETS[armorColorIndex], zIndex, renderShadow } : 
            { zIndex, renderShadow };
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
     * From Game.cpp and EquipmentSystem.decodeApprColor():
     * apprColor bit structure:
     *   - Bits 0-3: helmet color
     *   - Bits 4-7: boots color
     *   - Bits 8-11: leggings color
     *   - Bits 12-15: arms/shirt color
     *   - Bits 16-19: mantle color
     *   - Bits 20-23: armor/body color
     *   - Bits 24-27: shield color
     *   - Bits 28-31: weapon color
     * 
     * @param {Character} character
     * @param {string} category - Armor category
     * @returns {Object|null} - RGB offset or null
     */
    getArmorColorIndex(character, category) {
        const apprColor = character.apprColor || 0;
        let colorIndex = 0;
        
        switch (category) {
            case 'helmet':
                colorIndex = (apprColor) & 0x0F;  // Bits 0-3
                break;
            case 'boots':
                colorIndex = (apprColor >> 4) & 0x0F;  // Bits 4-7
                break;
            case 'legs':
                colorIndex = (apprColor >> 8) & 0x0F;  // Bits 8-11
                break;
            case 'shirt':
                colorIndex = (apprColor >> 12) & 0x0F;  // Bits 12-15
                break;
            case 'mantle':
                colorIndex = (apprColor >> 16) & 0x0F;  // Bits 16-19
                break;
            case 'body':
                colorIndex = (apprColor >> 20) & 0x0F;  // Bits 20-23
                break;
            default:
                return null;
        }
        
        if (colorIndex === 0) {
            return null;  // No color tint
        }
        
        return colorIndex;
    }
}


// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EquipmentsRenderer;
}

