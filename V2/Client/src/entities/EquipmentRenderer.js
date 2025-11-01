/**
 * EquipmentRenderer for Helbreath Web Client
 * Handles loading and rendering all equipment layers on characters
 * 
 * Based on Sources/Client/Game.cpp lines 8550-8887 (character rendering)
 * 
 * Equipment rendering follows C++ sprite index calculations:
 * - iBodyIndex = base + pose_offset
 * - iUndiesIndex = DEF_SPRID_UNDIES_M + underwear_type * 15 + pose
 * - iHairIndex = DEF_SPRID_HAIR_M + hairstyle * 15 + pose
 * - etc.
 */

class EquipmentRenderer {
    constructor() {
        this.pakLoader = new PakLoader();
        this.loadedSprites = new Map(); // Cache for loaded equipment sprites
        this.colorMapper = new ColorMapper();
    }
    
    /**
     * Load all equipment sprites for a character
     * Based on C++ equipment index calculations (lines 8582-8614)
     * @param {Character} character
     * @returns {Promise<Object>} - Map of equipment sprites
     */
    async loadEquipmentSprites(character) {
        const equipment = character.equipment;
        const gender = character.gender;
        const genderPrefix = gender === 'male' ? 'M' : 'W';
        const sprites = {};
        
        // Determine pose offset (iAdd in C++ code)
        // Based on weapon type and combat mode
        let poseOffset = 5; // Default: standing/peace mode
        if (equipment.combatMode !== 0) {
            // Combat mode: different poses based on weapon type
            const weapon = equipment.weapon;
            if (weapon === 0) poseOffset = 6;
            else if (weapon >= 1 && weapon <= 39) poseOffset = 6;
            else if (weapon >= 40 && weapon <= 59) poseOffset = 7; // Bows
            else poseOffset = 6;
        }
        
        try {
            // Load hair sprite (if has hair and no helm)
            // C++ line 8584: iHairIndex = DEF_SPRID_HAIR_M + hairStyle*15 + poseOffset
            if (equipment.hairStyle > 0 && equipment.helm === 0) {
                const hairPakName = `${genderPrefix}hr.pak`;
                // PAK index for hair: hairstyle * (total frames per style)
                // Based on C++ loading: for (i=0; i<12; i++) m_pSprite[BASE + i + 15*style]
                // Each hairstyle has 8 frames in PAK (one per direction)
                const hairPakIndex = equipment.hairStyle * 8 + poseOffset;
                console.log(`Loading hair: style=${equipment.hairStyle}, pose=${poseOffset}, pakIndex=${hairPakIndex}`);
                sprites.hair = await this.loadEquipmentPiece(hairPakName, hairPakIndex);
            }
            
            // Load underwear/undies sprite
            // C++ line 8583: iUndiesIndex = DEF_SPRID_UNDIES_M + underwear*15 + poseOffset
            if (equipment.underwear > 0) {
                const undiesPakName = `${genderPrefix}pt.pak`;
                const undiesPakIndex = equipment.underwear * 8 + poseOffset;
                console.log(`Loading underwear: type=${equipment.underwear}, pose=${poseOffset}, pakIndex=${undiesPakIndex}`);
                sprites.underwear = await this.loadEquipmentPiece(undiesPakName, undiesPakIndex);
            }
            
            // Load weapon sprite (if has weapon)
            if (equipment.weapon > 0) {
                const weaponPakName = `${genderPrefix}sw.pak`; // Swords for now
                // C++ line 8601: DEF_SPRID_WEAPON_M + weapon*64 + 8*4 + (dir - 1)
                // Weapon sprites are direction-specific
                sprites.weapon = await this.loadWeaponSprites(weaponPakName, equipment.weapon);
            }
            
            // Load shield sprite
            if (equipment.shield > 0) {
                const shieldPakName = `${genderPrefix}sh.pak`;
                sprites.shield = await this.loadShieldSprites(shieldPakName, equipment.shield);
            }
            
            // Load armor sprites
            if (equipment.armor > 0) {
                const armorPakName = this.getArmorPakName(equipment.armor, gender);
                if (armorPakName) {
                    const armorSpriteIndex = equipment.armor * 15 + poseOffset;
                    sprites.armor = await this.loadEquipmentPiece(armorPakName, armorSpriteIndex);
                }
            }
            
            // Load helm sprite
            if (equipment.helm > 0) {
                const helmPakName = this.getHelmPakName(equipment.helm, gender);
                if (helmPakName) {
                    const helmSpriteIndex = equipment.helm * 15 + poseOffset;
                    sprites.helm = await this.loadEquipmentPiece(helmPakName, helmSpriteIndex);
                }
            }
            
            // Load mantle/cape sprite
            if (equipment.mantle > 0) {
                const mantlePakName = this.getMantlePakName(equipment.mantle, gender);
                if (mantlePakName) {
                    const mantleSpriteIndex = equipment.mantle * 15 + poseOffset;
                    sprites.mantle = await this.loadEquipmentPiece(mantlePakName, mantleSpriteIndex);
                }
            }
            
        } catch (error) {
            console.error('Failed to load equipment:', error);
        }
        
        return sprites;
    }
    
    /**
     * Load a single equipment piece sprite
     * @param {string} pakName - PAK file name
     * @param {number} spriteIndex - Sprite index within PAK
     * @returns {Promise<Sprite>}
     */
    async loadEquipmentPiece(pakName, spriteIndex) {
        const cacheKey = `${pakName}:${spriteIndex}`;
        
        if (this.loadedSprites.has(cacheKey)) {
            return this.loadedSprites.get(cacheKey);
        }
        
        try {
            const pakPath = `resources/SPRITES/${pakName}`;
            const pak = await this.pakLoader.loadPakFile(pakPath);
            
            // Equipment pieces: each has multiple frame images
            // Check if sprite index is valid
            if (spriteIndex >= pak.directory.length || pak.directory[spriteIndex]?.blockStart === 0) {
                console.warn(`Equipment sprite ${spriteIndex} not found in ${pakName}`);
                return null;
            }
            
            const imageData = await pak.loadImage(spriteIndex);
            const sprite = new Sprite(imageData, pakName);
            
            this.loadedSprites.set(cacheKey, sprite);
            return sprite;
            
        } catch (error) {
            console.error(`Failed to load equipment from ${pakName}[${spriteIndex}]:`, error);
            return null;
        }
    }
    
    /**
     * Load weapon sprites (weapons are direction-specific)
     * @param {string} pakName
     * @param {number} weaponType
     * @returns {Promise<Object>} - Map of sprites by direction
     */
    async loadWeaponSprites(pakName, weaponType) {
        // Weapons are complex - for now return null
        // TODO: Implement weapon loading with direction support
        return null;
    }
    
    /**
     * Load shield sprites
     */
    async loadShieldSprites(pakName, shieldType) {
        // Shields are simpler - one sprite per type
        return null;
    }
    
    /**
     * Get armor PAK name from armor type
     */
    getArmorPakName(armorType, gender) {
        // Based on MakeSprite calls in Game.cpp
        // This needs full mapping - return null for now
        return null;
    }
    
    /**
     * Get helm PAK name from helm type
     */
    getHelmPakName(helmType, gender) {
        return null;
    }
    
    /**
     * Get mantle PAK name from mantle type
     */
    getMantlePakName(mantleType, gender) {
        return null;
    }
    
    /**
     * Render all equipment layers on character
     * Based on C++ rendering order (lines 8804-8887)
     * @param {CanvasRenderingContext2D} ctx
     * @param {number} x - Screen X
     * @param {number} y - Screen Y
     * @param {Character} character
     * @param {Object} sprites - Loaded equipment sprites
     * @param {Object} options - Rendering options (scale, etc.)
     */
    renderEquipmentLayers(ctx, x, y, character, sprites, options = {}) {
        const { scale = 1.0 } = options;
        const direction = character.direction; // 0-7
        const frame = character.frame; // Animation frame within direction
        
        // Calculate equipment frame: (dir - 1) * 8 + frame
        // C++ uses (_tmp_cDir-1) * 8 + _tmp_cFrame
        const equipFrame = direction * 8 + frame;
        
        // Equipment colors from apprColor
        const colors = character.equipmentColors || {};
        
        // Rendering order from C++ (lines 8809-8887):
        // 1. Mantle (if drawing order == 0)
        // 2. Underwear (no color)
        // 3. Hair (with color if no helm)
        // 4. Boots
        // 5. Pants/Leggings
        // 6. Arm armor
        // 7. Body armor
        // 8. Helm
        // 9. Mantle (if drawing order == 2)
        // 10. Shield
        // 11. Weapon (if drawing order == 0)
        // 12. Mantle (if drawing order == 1)
        
        // C++ code uses SAME sX, sY for all sprites - alignment comes from pivot points!
        // Simplified for now - render basic equipment
        
        if (sprites.underwear) {
            // C++ line 8815: No color for underwear
            console.log(`Drawing underwear at (${x}, ${y}), frame=${equipFrame}, scale=${scale}`);
            sprites.underwear.draw(ctx, x, y, equipFrame, { scale });
        }
        
        if (sprites.hair && !sprites.helm) {
            // C++ line 8818-8819: Hair with RGB color offset
            const hairColorOffset = this.colorMapper.getHairColorOffset(character.equipment.hairColor || 0);
            console.log(`Drawing hair at (${x}, ${y}), frame=${equipFrame}, scale=${scale}, color offset={r:${hairColorOffset.r}, g:${hairColorOffset.g}, b:${hairColorOffset.b}}`);
            sprites.hair.draw(ctx, x, y, equipFrame, { scale, tint: hairColorOffset });
        }
        
        if (sprites.weapon) {
            // Weapon rendering with color
            const weaponColorOffset = this.colorMapper.getWeaponColorOffset(colors.weaponColor || 0);
            console.log(`Drawing weapon at (${x}, ${y}), frame=${frame}, scale=${scale}`);
            sprites.weapon.draw(ctx, x, y, frame, { scale, tint: weaponColorOffset });
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EquipmentRenderer;
}

