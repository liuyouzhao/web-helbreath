/**
 * EquipmentSystem for Helbreath Web Client
 * EXACT port from Sources/Client/Game.cpp lines 8573-8690
 * Handles decoding appr values into equipment sprite indices
 */

class EquipmentSystem {
    constructor() {
        // Sprite ID constants from Game.h
        this.DEF_SPRID_ITEMGROUND_PIVOTPOINT_X = 32;
        this.DEF_SPRID_ITEMGROUND_PIVOTPOINT_Y = 44;
        
        // Male character equipment sprite bases
        this.DEF_SPRID_UNDIES_M = 1400;
        this.DEF_SPRID_HAIR_M = 1600;
        this.DEF_SPRID_BODYARMOR_M = 3200;
        this.DEF_SPRID_BERK_M = 2000;  // Arms
        this.DEF_SPRID_LEGG_M = 2200;  // Pants
        this.DEF_SPRID_BOOT_M = 2400;
        this.DEF_SPRID_WEAPON_M = 3000;
        this.DEF_SPRID_SHIELD_M = 6500;
        this.DEF_SPRID_MANTLE_M = 9600;
        this.DEF_SPRID_HEAD_M = 9200;  // Helm
        
        // Female character equipment sprite bases
        this.DEF_SPRID_UNDIES_W = 11400;
        this.DEF_SPRID_HAIR_W = 11600;
        this.DEF_SPRID_BODYARMOR_W = 13200;
        this.DEF_SPRID_BERK_W = 12000;  // Arms
        this.DEF_SPRID_LEGG_W = 12200;  // Pants
        this.DEF_SPRID_BOOT_W = 12400;
        this.DEF_SPRID_WEAPON_W = 13000;
        this.DEF_SPRID_SHIELD_W = 16500;
        this.DEF_SPRID_MANTLE_W = 19600;
        this.DEF_SPRID_HEAD_W = 19200;  // Helm
    }
    
    /**
     * Calculate equipment sprite indices for a specific animation pose
     * Based on C++ Game.cpp DrawObject_On* functions
     * @param {number} appr1 - Appearance value 1 (hair, skin, underwear)
     * @param {number} appr2 - Appearance value 2 (weapon, shield)
     * @param {number} appr3 - Appearance value 3 (armor, helm, arms, pants)
     * @param {number} appr4 - Appearance value 4 (boots, mantle)
     * @param {number} ownerType - Character type (1-3=male, 4-6=female)
     * @param {number} dir - Direction (1-8 in C++, we convert from 0-7)
     * @param {number} iAdd - Body animation pose (0-14)
     * @param {number} weaponOffset - Weapon animation offset (differs from body!)
     * @param {number} shieldOffset - Shield animation offset (differs from body!)
     * @returns {Object} - Equipment indices ready for rendering
     */
    calculateEquipmentIndices(appr1, appr2, appr3, appr4, ownerType, dir, iAdd, weaponOffset, shieldOffset) {
        const indices = {
            iAdd: iAdd,  // Use the provided pose instead of calculating it
            iUndiesIndex: -1,
            iHairIndex: -1,
            iBodyArmorIndex: -1,
            iArmArmorIndex: -1,
            iPantsIndex: -1,
            iBootsIndex: -1,
            iWeaponIndex: -1,
            iShieldIndex: -1,
            iMantleIndex: -1,
            iHelmIndex: -1,
            iAdd: 5,  // Pose offset
            iWeapon: 0,
            iSkirtDraw: 0
        };
        
        // Direction is already in C++ format (1-8) when passed from CharacterRenderer
        const cDir = dir;
        
        // Determine base sprites based on gender
        const isMale = (ownerType >= 1 && ownerType <= 3);
        const baseUndies = isMale ? this.DEF_SPRID_UNDIES_M : this.DEF_SPRID_UNDIES_W;
        const baseHair = isMale ? this.DEF_SPRID_HAIR_M : this.DEF_SPRID_HAIR_W;
        const baseBodyArmor = isMale ? this.DEF_SPRID_BODYARMOR_M : this.DEF_SPRID_BODYARMOR_W;
        const baseArms = isMale ? this.DEF_SPRID_BERK_M : this.DEF_SPRID_BERK_W;
        const basePants = isMale ? this.DEF_SPRID_LEGG_M : this.DEF_SPRID_LEGG_W;
        const baseBoots = isMale ? this.DEF_SPRID_BOOT_M : this.DEF_SPRID_BOOT_W;
        const baseWeapon = isMale ? this.DEF_SPRID_WEAPON_M : this.DEF_SPRID_WEAPON_W;
        const baseShield = isMale ? this.DEF_SPRID_SHIELD_M : this.DEF_SPRID_SHIELD_W;
        const baseMantle = isMale ? this.DEF_SPRID_MANTLE_M : this.DEF_SPRID_MANTLE_W;
        const baseHelm = isMale ? this.DEF_SPRID_HEAD_M : this.DEF_SPRID_HEAD_W;
        
        // Use the provided pose (iAdd) for ALL equipment calculations
        // This is critical for animations to work correctly!
        
        // Calculate all equipment indices using the pose
        indices.iUndiesIndex = baseUndies + (appr1 & 0x000F) * 15 + iAdd;
        indices.iHairIndex = baseHair + ((appr1 & 0x0F00) >> 8) * 15 + iAdd;
        
        // Body armor (unless hidden by appr4 flag)
        if ((appr4 & 0x80) == 0) {
            if (((appr3 & 0xF000) >> 12) != 0) {
                indices.iBodyArmorIndex = baseBodyArmor + ((appr3 & 0xF000) >> 12) * 15 + iAdd;
            }
        }
        
        // Arms
        if ((appr3 & 0x000F) != 0) {
            indices.iArmArmorIndex = baseArms + (appr3 & 0x000F) * 15 + iAdd;
        }
        
        // Pants/Leggings
        if (((appr3 & 0x0F00) >> 8) != 0) {
            indices.iPantsIndex = basePants + ((appr3 & 0x0F00) >> 8) * 15 + iAdd;
            if (((appr3 & 0x0F00) >> 8) == 1) indices.iSkirtDraw = 1; // Skirt for female
        }
        
        // Boots
        if (((appr4 & 0xF000) >> 12) != 0) {
            indices.iBootsIndex = baseBoots + ((appr4 & 0xF000) >> 12) * 15 + iAdd;
        }
        
        // Weapon - C++ uses DIFFERENT offset than body pose!
        // Weapon sprite ID INCLUDES direction: base + weapon*64 + 8*pose + (dir-1)
        // C++ line 8601: iWeaponIndex = DEF_SPRID_WEAPON_M + weapon*64 + 8*4 + (_tmp_cDir - 1)
        // Rendered with ONLY frame number (C++ line 8744): PutSpriteFast(x, y, _tmp_cFrame)
        if (weaponOffset !== -1 && ((appr2 & 0x0FF0) >> 4) != 0) {
            const weaponType = (appr2 & 0x0FF0) >> 4;
            indices.iWeaponIndex = baseWeapon + weaponType * 64 + 8 * weaponOffset + (cDir - 1);
        }
        
        // Shield - sprite ID does NOT include direction
        // C++ line 8604: iShieldIndex = DEF_SPRID_SHIELD_M + shield*8 + 4
        // Rendered with direction in frame: (dir-1)*8 + frame (C++ line 8869)
        if (shieldOffset !== -1 && (appr2 & 0x000F) != 0) {
            indices.iShieldIndex = baseShield + (appr2 & 0x000F) * 8 + shieldOffset;
        }
        
        // Mantle
        if (((appr4 & 0x0F00) >> 8) != 0) {
            indices.iMantleIndex = baseMantle + ((appr4 & 0x0F00) >> 8) * 15 + iAdd;
        }
        
        // Helm
        if (((appr3 & 0x00F0) >> 4) != 0) {
            indices.iHelmIndex = baseHelm + ((appr3 & 0x00F0) >> 4) * 15 + iAdd;
        }
        
        return indices;
    }
    
    /**
     * Decode apprColor (same as before)
     */
    decodeApprColor(apprColor) {
        return {
            helmColor:     (apprColor) & 0x0F,
            bootsColor:    (apprColor >> 4) & 0x0F,
            leggingsColor: (apprColor >> 8) & 0x0F,
            armsColor:     (apprColor >> 12) & 0x0F,
            mantleColor:   (apprColor >> 16) & 0x0F,
            armorColor:    (apprColor >> 20) & 0x0F,
            shieldColor:   (apprColor >> 24) & 0x0F,
            weaponColor:   (apprColor >> 28) & 0x0F
        };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EquipmentSystem;
}
