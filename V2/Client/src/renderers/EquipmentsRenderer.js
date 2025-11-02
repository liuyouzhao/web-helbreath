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
        
        // Drawing order tables (C++ Game.cpp line 19-20)
        this.weaponDrawOrder = [0, 1, 0, 0, 0, 0, 0, 1, 1];  // When to draw weapon (0=after, 1=before)
        this.mantleDrawOrder = [1, 1, 1, 0, 0, 0, 2, 2];     // Mantle layer order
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
        // C++ only checks: if (((_tmp_sAppr2 & 0x0FF0) >> 4) == 0) iWeaponIndex = -1;
        const weaponType = (appr2 & 0x0FF0) >> 4;
        
        if (weaponType === 0) {
            return null;  // No weapon type set
        }
        
        // Map character pose (0-11) to weapon pose (0-6)
        const weaponPose = this.mapCharacterPoseToWeaponPose(pose);
        if (weaponPose === -1) {
            return null;  // This character pose doesn't use weapons
        }
        
        return EQUIPMENTS_SPRITE_MANAGER.getWeaponSprite(weaponType, weaponPose, character.direction);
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
     * @returns {Object} - RGB offset {r, g, b}
     */
    getWeaponColor(character) {
        const apprColor = character.apprColor || 0;
        
        // Weapon color from bits 28-31 (Game.cpp line 8550)
        const colorIndex = (apprColor & 0xF0000000) >>> 28;
        
        return this.colorMapper.getEquipmentColorRGB(colorIndex);
    }
    
    /**
     * Render equipment layers
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {Character} character - Character object
     * @param {EquipmentsAnimation} animation - Animation state object
     * @param {number} scale - Rendering scale (default 1.0)
     */
    render(ctx, x, y, character, animation, scale = 1.0) {
        const frame = animation.getCurrentFrame();
        
        // TODO: Full C++ draw order (Game.cpp line 8741-8879):
        // Note: Weapons with drawOrder==1 should be drawn BEFORE body!
        // This is handled in CharacterVisualization if needed
        
        // 1. Mantle (if draw order == 0)
        // TODO: Implement mantle rendering
        
        // 2. Underwear
        const underwearSprite = this.getUnderwearSprite(character, animation.currentPose);
        if (underwearSprite) {
            const underwearFrame = this.frameMapper.getMaterializedUnderwearFrame(
                character.direction,
                frame,
                underwearSprite.totalFrames
            );
            underwearSprite.draw(ctx, x, y, underwearFrame);
        }
        
        // 3. Boots (if skirt draw == 1)
        // 4. Pants
        // 5. Arm Armor
        // 6. Boots (if skirt draw == 0)
        // 7. Body Armor
        // 8. Helmet
        // 9. Mantle (if draw order == 2)
        // 10. Shield
        
        // 11. Weapon (if drawOrder[dir] == 0)
        // Note: Weapons with drawOrder==1 are drawn in renderWeaponFirst()
        if (this.weaponDrawOrder[character.direction] === 0) {
            this.renderWeapon(ctx, x, y, character, animation);
        }
        
        // 12. Mantle (if draw order == 1)
        
        return true;
    }
    
    /**
     * Render weapons that should be drawn BEFORE body (drawOrder == 1)
     * Called separately by CharacterVisualization before body rendering
     */
    renderWeaponFirst(ctx, x, y, character, animation) {
        if (this.weaponDrawOrder[character.direction] === 1) {
            this.renderWeapon(ctx, x, y, character, animation);
        }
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
        if (!weaponSprite) {
            const appr2 = character.appr2 || 0;
            const weaponType = (appr2 & 0x0FF0) >> 4;
            if (weaponType > 0) {
                const weaponPose = this.mapCharacterPoseToWeaponPose(pose);
                if (weaponPose !== -1) {
                    console.warn(`⚠️ Weapon sprite not found: type=${weaponType}, charPose=${pose}, weaponPose=${weaponPose}, dir=${character.direction}`);
                }
            }
            return;
        }
        
        const weaponColor = this.getWeaponColor(character);
        const frame = animation.getCurrentFrame();
        const weaponFrame = this.frameMapper.getMaterializedWeaponFrame(character.direction, frame, weaponSprite.totalFrames);
        
        // Draw weapon with color tint if color is not 0
        const apprColor = character.apprColor || 0;
        const colorIndex = (apprColor & 0xF0000000) >>> 28;
 
        if (colorIndex === 0) {
            weaponSprite.draw(ctx, x, y, weaponFrame);
        } else {
            weaponSprite.draw(ctx, x, y, weaponFrame, { tint: weaponColor });
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EquipmentsRenderer;
}

