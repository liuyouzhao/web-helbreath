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
            { r: 18, g: 26, b: 17 }    // 15: White/Light
        ];
        
        // Equipment color tables (m_wR, m_wG, m_wB from C++ code)
        // These are initialized somewhere in C++ but values aren't in the code we can see
        // For now, use the same as hair colors as they seem to share the palette
        this.EQUIPMENT_COLOR_OFFSETS = this.HAIR_COLOR_OFFSETS;
        
        // Weapon-specific color tables (m_wWR, m_wWG, m_wWB)
        // Weapons have a different color system
        this.WEAPON_COLOR_OFFSETS = this.HAIR_COLOR_OFFSETS; // Placeholder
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

