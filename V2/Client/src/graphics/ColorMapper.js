/**
 * ColorMapper for Helbreath Web Client
 * Handles color ID to RGB offset mapping based on C++ color tables
 * 
 * Direct port from Sources/Client/Game.cpp:
 * - _GetHairColorRGB() (lines 4665-4721)
 * - m_wR, m_wG, m_wB color tables (Game.h line 886-887)
 * 
 * Colors are RGB OFFSETS that are ADDED to pixel values, not multiplied!
 */

class ColorMapper {
    constructor() {
        // Hair/Equipment color offsets from _GetHairColorRGB()
        // With DEF_EQUILIBRIUM_PROJECT defined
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
            { r: 27, g: 17, b: 27 }    // 15: White/Light
        ];
        
        // Equipment color tables from C++ Game.cpp lines 696-709
        // These are RGB values, converted to offsets by subtracting m_wR[0], m_wG[0], m_wB[0]
        const baseR = 200/2, baseG = 200/2, baseB = 200/2;  // m_wR[0], m_wG[0], m_wB[0]
        
        this.EQUIPMENT_COLOR_OFFSETS = [
            { r: 0, g: 0, b: 0 },                                          // 0: No color (base)
            { r: 0x50/2 - baseR, g: 0x50/2 - baseG, b: 0xC0/2 - baseB },  // 1: Indigo Blue
            { r: 79 - baseR, g: 79 - baseG, b: 62 - baseB },              // 2: Custom Weapon
            { r: 135 - baseR, g: 104 - baseG, b: 30 - baseB },            // 3: Gold
            { r: 255/2 - baseR, g: 36/2 - baseG, b: 0 - baseB },          // 4: Crimson
            { r: 10 - baseR, g: 60 - baseG, b: 10 - baseB },              // 5: Green
            { r: 0x50/2 - baseR, g: 0x50/2 - baseG, b: 0x50/2 - baseB },  // 6: Gray
            { r: 0x5F/2 - baseR, g: 0x9E/2 - baseG, b: 0xA0/2 - baseB },  // 7: Aqua
            { r: 0xFF/2 - baseR, g: 0x69/2 - baseG, b: 0xB4/2 - baseB },  // 8: Pink
            { r: 90 - baseR, g: 60 - baseG, b: 90 - baseB },              // 9: Violet
            { r: 0 - baseR, g: 35 - baseG, b: 60 - baseB },               // 10: Blue
            { r: 0xD2/2 - baseR, g: 0xB4/2 - baseG, b: 0x8C/2 - baseB },  // 11: Tan
            { r: 0xBD/2 - baseR, g: 0xB7/2 - baseG, b: 0x6B/2 - baseB }   // 12: Khaki
        ];
        
        // Weapon/Equipment color tables (m_wWR, m_wWG, m_wWB)
        // From Game.cpp lines 679-694, offsets calculated from base RGB(100,100,100)
        this.WEAPON_COLOR_OFFSETS = [
            { r: 0, g: 0, b: 0 },         // 0: No color
            { r: -20, g: -30, b: -30 },   // 1: Light-blue Special agile (80,70,70)
            { r: -30, g: -30, b: -20 },   // 2: Light-blue (70,70,80)
            { r: -30, g: -30, b: -20 },   // 3: Light-blue (70,70,80)
            { r: -30, g: 0, b: -30 },     // 4: Green (70,100,70)
            { r: 30, g: -10, b: -90 },    // 5: Critical (130,90,10)
            { r: -58, g: -47, b: 11 },    // 6: Heavy-blue (42,53,111)
            { r: 45, g: 45, b: 45 },      // 7: White (145,145,145)
            { r: 20, g: 0, b: 20 },       // 8: Violet (120,100,120)
            { r: -5, g: -15, b: -15 },   // 9: Heavy-Red (75,10,10)
            { r: -10, g: -10, b: -10 },// 10: Black (0,0,0)
            { r: -10, g: -10, b: -4 }, // 11: Knight (0,0,60)
            { r: -3, g: -10, b: -10 },// 12: Black <-> Red StormBringer (0,0,0)
            { r: 7, g: 7, b: 7 },      // 13: White <-> Yellow (145,145,145)
            { r: 0, g: -30, b: 0 },       // 14: Blue <-> Red (70,70,70)
            { r: 7, g: 7, b: -5 }       // 15: Golden special weapon (135,104,30)
        ];
    }
    
    /**
     * Get RGB offset for hair color
     * @param {number} colorId - Color ID (0-15)
     * @returns {Object} - {r, g, b} offset values
     */
    getHairColorOffset(colorId) {
        if (colorId < 0 || colorId >= this.HAIR_COLOR_OFFSETS.length) {
            return { r: 0, g: 0, b: 0 };
        }
        return this.HAIR_COLOR_OFFSETS[colorId];
    }
    
    /**
     * Get RGB offset for equipment color
     * @param {number} colorId - Color ID (0-15)
     * @returns {Object} - {r, g, b} offset values
     */
    getEquipmentColorOffset(colorId) {
        if (colorId < 0 || colorId >= this.EQUIPMENT_COLOR_OFFSETS.length) {
            return { r: 0, g: 0, b: 0 };
        }
        return this.EQUIPMENT_COLOR_OFFSETS[colorId];
    }
    
    /**
     * Get RGB offset for weapon color
     * Uses weapon color table (m_wWR, m_wWG, m_wWB)
     * @param {number} colorId - Color ID (0-15)
     * @returns {Object} - {r, g, b} offset values
     */
    getWeaponColorOffset(colorId) {
        if (colorId < 0 || colorId >= this.WEAPON_COLOR_OFFSETS.length) {
            return { r: 0, g: 0, b: 0 };
        }
        return this.WEAPON_COLOR_OFFSETS[colorId];
    }
    
    /**
     * Alias for getWeaponColorOffset (for equipment that uses the same table)
     * @param {number} colorId - Color ID (0-15)
     * @returns {Object} - {r, g, b} offset values
     */
    getEquipmentColorRGB(colorId) {
        return this.getWeaponColorOffset(colorId);
    }
    
    /**
     * Get RGB offset for armor color (same as equipment)
     * @param {number} colorId - Color ID (0-15)
     * @returns {Object} - {r, g, b} offset values
     */
    getArmorColorOffset(colorId) {
        return this.getEquipmentColorOffset(colorId);
    }
    
    /**
     * Apply color offset to sprite using C++ algorithm
     * Matches PutSpriteRGB() - adds offset to each pixel, clamped to 0-255
     * @param {ImageData} imageData - Sprite image data
     * @param {Object} colorOffset - {r, g, b} offset
     * @returns {ImageData} - Color-adjusted image data
     */
    applyColorOffset(imageData, colorOffset) {
        const pixels = new Uint8ClampedArray(imageData.data);
        
        for (let i = 0; i < pixels.length; i += 4) {
            if (pixels[i + 3] > 0) { // Only modify non-transparent pixels
                pixels[i + 0] = Math.max(0, Math.min(255, pixels[i + 0] + colorOffset.r));
                pixels[i + 1] = Math.max(0, Math.min(255, pixels[i + 1] + colorOffset.g));
                pixels[i + 2] = Math.max(0, Math.min(255, pixels[i + 2] + colorOffset.b));
            }
        }
        
        return new ImageData(pixels, imageData.width, imageData.height);
    }
}

// Export singleton
if (typeof window !== 'undefined') {
    window.COLOR_MAPPER = new ColorMapper();
}

// Export for modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ColorMapper;
}

