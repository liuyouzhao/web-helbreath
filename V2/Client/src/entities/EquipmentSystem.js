/**
 * Equipment Sprite System for Helbreath Web Client
 * Based on Sources/Server/Game.cpp lines 8268, 13936-14073, 31078-31086
 * 
 * Equipment appearance values (appr1-4) are 16-bit bitfields encoding equipment IDs:
 * 
 * appr1 (16-bit): [Sources/Server/Game.cpp line 8268]
 *   - Bits 0-3:   Underwear type (0-15)
 *   - Bits 4-7:   Hair color (0-15)
 *   - Bits 8-15:  Hair style (0-7, wraps at 7)
 * 
 * appr2 (16-bit):
 *   - Bits 0-3:   Shield (left hand)
 *   - Bits 4-11:  Weapon (right hand/two-hand)
 *   - Bits 12-15: Combat mode/status
 * 
 * appr3 (16-bit):
 *   - Bits 0-3:   Undershirt/Arms
 *   - Bits 4-7:   Helm/Head
 *   - Bits 8-11:  Leggings/Pants
 *   - Bits 12-15: Body Armor
 * 
 * appr4 (16-bit):
 *   - Bits 0-3:   Special effects (glow, etc.)
 *   - Bits 8-11:  Mantle/Cape
 *   - Bits 12-15: Boots/Feet
 * 
 * Equipment is rendered in layers on top of character body:
 * 1. Body (naked)
 * 2. Underwear
 * 3. Leggings
 * 4. Boots
 * 5. Armor
 * 6. Arms/Undershirt
 * 7. Mantle/Cape
 * 8. Weapon (in hand)
 * 9. Shield
 * 10. Helm/Head
 * 11. Hair
 */

class EquipmentSystem {
    constructor() {
        // Helbreath HAIR color palette (RGB offsets, not multipliers!)
        // Based on Sources/Client/Game.cpp lines 4665-4720 (_GetHairColorRGB)
        // These are ADDED to pixel RGB values (clamped to 0-255)
        this.HAIR_COLOR_OFFSETS = [
            { r: 14, g: -5, b: -5 },   // 0: Dark red
            { r: 20, g: 0, b: 0 },     // 1: Orange
            { r: 22, g: 13, b: -10 },  // 2: Light brown
            { r: 0, g: 10, b: 0 },     // 3: Green
            { r: 0, g: 0, b: 22 },     // 4: Bright blue
            { r: -5, g: -5, b: 15 },   // 5: Dark blue
            { r: 15, g: -5, b: 16 },   // 6: Purple
            { r: -6, g: -6, b: -6 },   // 7: Black (darker)
            { r: 6, g: -2, b: -6 },    // 8: Dark brown
            { r: 10, g: 3, b: -10 },   // 9: Brown
            { r: 14, g: 7, b: -14 },   // 10: Light brown
            { r: 18, g: 20, b: 6 },    // 11: Blonde
            { r: 22, g: 24, b: -24 },  // 12: Golden blonde
            { r: 12, g: 12, b: 9 },    // 13: Salt & pepper
            { r: 15, g: 19, b: 13 },   // 14: Light grey
            { r: 17, g: 26, b: 18 }    // 15: White/Pink tint (maybe BGR?)
        ];
        
        // Equipment sprite ID base offsets (from SpriteID.h)
        this.MALE_OFFSETS = {
            UNDIES: 1400,
            HAIR: 1600,
            BODYARMOR: 1800,
            BERK: 2100,      // Berserker armor variant
            LEGGINGS: 2300,
            BOOTS: 2500,
            MANTLE: 2600,    // Capes
            HEAD: 2750,      // Helms
            WEAPON: 3000,
            SHIELD: 6500
        };
        
        this.FEMALE_OFFSETS = {
            UNDIES: 11400,
            HAIR: 11600,
            BODYARMOR: 11800,
            BERK: 12100,
            LEGGINGS: 12300,
            BOOTS: 12500,
            MANTLE: 12600,
            HEAD: 12750,
            WEAPON: 13000,
            SHIELD: 16500
        };
        
        // Frames per equipment piece
        this.FRAMES_PER_PIECE = 15;  // Sprite ID spacing
        this.ANIM_FRAMES = 12;       // Animation frames per piece
    }
    
    /**
     * Decode appr1-4 values into individual equipment IDs
     * Based on Sources/Server/Game.cpp SetItemCount function
     * 
     * appr1 encoding (from Sources/Server/Game.cpp line 8268):
     * appr1 = (hairStyle << 8) | (hairColor << 4) | (underwear)
     * 
     * Example: appr1 = 1267
     * - Binary: 0000 0100 1111 0011
     * - Hair style = (1267 >> 8) = 4
     * - Hair color = (1267 >> 4) & 0x0F = 15  
     * - Underwear = 1267 & 0x0F = 3
     * 
     * @param {number} appr1 - Appearance bitfield (hair, color, underwear)
     * @param {number} appr2 - Appearance value 2 (weapon, shield)
     * @param {number} appr3 - Appearance value 3 (armor, helm, legs, arms)
     * @param {number} appr4 - Appearance value 4 (boots, cape, effects)
     * @returns {Object} - Decoded equipment IDs
     */
    decodeApprValues(appr1, appr2, appr3, appr4, apprColor = 0) {
        // appr1 is a BITFIELD! (from Sources/Server/Game.cpp line 8268)
        // appr1 = (hairStyle << 8) | (hairColor << 4) | (underwear)
        //
        // Bits 0-3:   Underwear type (0-15)
        // Bits 4-7:   Hair color (0-15)
        // Bits 8-15:  Hair style (0-7, max is 7 per line 31084)
        
        const hairStyle = (appr1 >> 8) & 0xFF;       // Bits 8-15
        const hairColor = (appr1 >> 4) & 0x0F;       // Bits 4-7
        const underwear = appr1 & 0x0F;              // Bits 0-3
        
        return {
            // appr1 decoded (bitfield, NOT a sprite ID!)
            hairStyle: hairStyle,                     // 0-7
            hairColor: hairColor,                     // 0-15
            underwear: underwear,                     // 0-15
            
            // appr2 decoding
            shield:    (appr2 & 0x000F),              // Bits 0-3
            weapon:    (appr2 & 0x0FF0) >> 4,         // Bits 4-11
            combatMode: (appr2 & 0xF000) >> 12,       // Bits 12-15
            
            // appr3 decoding
            arms:      (appr3 & 0x000F),              // Bits 0-3 (undershirt)
            helm:      (appr3 & 0x00F0) >> 4,         // Bits 4-7
            leggings:  (appr3 & 0x0F00) >> 8,         // Bits 8-11
            armor:     (appr3 & 0xF000) >> 12,        // Bits 12-15
            
            // appr4 decoding
            effectType: (appr4 & 0x000F),             // Bits 0-3 (glow effects)
            mantle:    (appr4 & 0x0F00) >> 8,         // Bits 8-11
            boots:     (appr4 & 0xF000) >> 12,        // Bits 12-15
        };
    }
    
    /**
     * Decode equipment colors from apprColor value
     * Based on Sources/Server/Game.cpp lines 13942-14008
     * 
     * apprColor is a 32-bit value encoding individual equipment piece colors:
     * - Bits 0-3:   Helm color
     * - Bits 4-7:   Boots color
     * - Bits 8-11:  Leggings color
     * - Bits 12-15: Arms color
     * - Bits 16-19: Mantle color
     * - Bits 20-23: Armor color
     * - Bits 24-27: Shield color
     * - Bits 28-31: Weapon color
     */
    decodeApprColor(apprColor) {
        return {
            helmColor:     (apprColor) & 0x0F,              // Bits 0-3
            bootsColor:    (apprColor >> 4) & 0x0F,         // Bits 4-7
            leggingsColor: (apprColor >> 8) & 0x0F,         // Bits 8-11
            armsColor:     (apprColor >> 12) & 0x0F,        // Bits 12-15
            mantleColor:   (apprColor >> 16) & 0x0F,        // Bits 16-19
            armorColor:    (apprColor >> 20) & 0x0F,        // Bits 20-23
            shieldColor:   (apprColor >> 24) & 0x0F,        // Bits 24-27
            weaponColor:   (apprColor >> 28) & 0x0F         // Bits 28-31
        };
    }
    
    /**
     * Get equipment sprite IDs for a character from decoded appr values
     * @param {Character} character 
     * @param {Object} equipment - Decoded equipment data from decodeApprValues()
     * @returns {Object} - Sprite IDs for each equipment slot
     */
    getEquipmentSpriteIds(character, equipment) {
        const offsets = character.gender === 'male' ? this.MALE_OFFSETS : this.FEMALE_OFFSETS;
        const spriteIds = {};
        
        // Calculate sprite ID for each equipment piece
        // Formula: BASE_OFFSET + FRAMES_PER_PIECE * equipmentID
        
        // Hair - default to style 1 if not specified
        const hairStyle = equipment.hairStyle || 1;
        if (hairStyle > 0) {
            spriteIds.hair = offsets.HAIR + this.FRAMES_PER_PIECE * hairStyle;
        }
        
        // Arms/Undershirt (bits 0-3 of appr3)
        if (equipment.arms !== undefined && equipment.arms > 0) {
            spriteIds.arms = offsets.UNDIES + this.FRAMES_PER_PIECE * equipment.arms;
        }
        
        // Helm/Head (bits 4-7 of appr3)
        if (equipment.helm !== undefined && equipment.helm > 0) {
            spriteIds.helm = offsets.HEAD + this.FRAMES_PER_PIECE * equipment.helm;
        }
        
        // Leggings (bits 8-11 of appr3)
        if (equipment.leggings !== undefined && equipment.leggings > 0) {
            spriteIds.leggings = offsets.LEGGINGS + this.FRAMES_PER_PIECE * equipment.leggings;
        }
        
        // Body Armor (bits 12-15 of appr3)
        if (equipment.armor !== undefined && equipment.armor > 0) {
            spriteIds.armor = offsets.BODYARMOR + this.FRAMES_PER_PIECE * equipment.armor;
        }
        
        // Boots (bits 12-15 of appr4)
        if (equipment.boots !== undefined && equipment.boots > 0) {
            spriteIds.boots = offsets.BOOTS + this.FRAMES_PER_PIECE * equipment.boots;
        }
        
        // Mantle/Cape (bits 8-11 of appr4)
        if (equipment.mantle !== undefined && equipment.mantle > 0) {
            spriteIds.mantle = offsets.MANTLE + this.FRAMES_PER_PIECE * equipment.mantle;
        }
        
        // Weapon (bits 4-11 of appr2)
        // Weapons use 64 frames per type (8 directions * 8 animation frames)
        if (equipment.weapon !== undefined && equipment.weapon > 0) {
            spriteIds.weapon = offsets.WEAPON + 64 * equipment.weapon;
        }
        
        // Shield (bits 0-3 of appr2)
        if (equipment.shield !== undefined && equipment.shield > 0) {
            spriteIds.shield = offsets.SHIELD + this.FRAMES_PER_PIECE * equipment.shield;
        }
        
        return spriteIds;
    }
    
    /**
     * Get the correct frame number for equipment sprite based on character's action
     * @param {Character} character - The character
     * @param {string} slotName - Equipment slot ('weapon', 'armor', etc.)
     * @returns {number} - Frame number to display
     */
    getEquipmentFrameForAction(character, slotName) {
        // Equipment sprites have 12 animation frames
        // Direction: 0-7 (8 directions)
        // Action frames: 0-11 within each direction
        
        const direction = character.direction || 0;
        const actionFrame = character.frame || 0;
        
        if (slotName === 'weapon') {
            // Weapons have 64 frames total: 8 directions * 8 action frames
            return (direction * 8) + (actionFrame % 8);
        } else {
            // Other equipment has 15 sprite slots * 12 frames each
            return (direction * this.ANIM_FRAMES) + (actionFrame % this.ANIM_FRAMES);
        }
    }
    
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EquipmentSystem;
}

