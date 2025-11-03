/**
 * ColorMapper for Helbreath Web Client
 * Handles color ID to RGB offset mapping based on C++ color tables
 * 
 * Direct port from Sources/Client/Game.cpp:
 * - _GetHairColorRGB() (lines 4665-4721)
 * - m_wR, m_wG, m_wB color tables (Game.h line 886-887)
 * 
 * Colors are RGB OFFSETS that are ADDED to pixel values, not multiplied!
 * 
 * Usage: ColorMapper.getHairColorOffset(5) - no instantiation needed
 */

class ColorMapper {
    // Hair/Equipment color offsets from _GetHairColorRGB()
    // With DEF_EQUILIBRIUM_PROJECT defined
    static HAIR_COLOR_OFFSETS = [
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
    static EQUIPMENT_COLOR_OFFSETS = [
        { r: 0, g: 0, b: 0 },        // 0: No color (base)
        { r: -3, g: -3, b: 6 },      // 1: Indigo Blue (subtle blue tint)
        { r: -3, g: -3, b: -3 },     // 2: Custom Weapon (slight dark tint)
        { r: 9, g: 6, b: -9 },       // 3: Gold (warm golden tint)
        { r: 9, g: -6, b: -9 },      // 4: Crimson (red tint)
        { r: -6, g: 6, b: -6 },      // 5: Green (green tint)
        { r: -6, g: -6, b: -6 },     // 6: Gray (darker neutral)
        { r: -3, g: 6, b: 6 },       // 7: Aqua (cyan tint)
        { r: 6, g: -3, b: 6 },       // 8: Pink (pink tint)
        { r: 3, g: -3, b: 6 },       // 9: Violet (purple tint)
        { r: -6, g: -3, b: 6 },      // 10: Blue (blue tint)
        { r: 6, g: 6, b: -3 },       // 11: Tan (warm tan tint)
        { r: 6, g: 6, b: -3 }        // 12: Khaki (earthy tint)
    ];
    
    // Weapon/Equipment color tables (m_wWR, m_wWG, m_wWB)
    // From Game.cpp lines 679-694, offsets calculated from base RGB(100,100,100)
    static WEAPON_COLOR_OFFSETS = [
        { r: 0, g: 0, b: 0 },         // 0: No color
        { r: -24, g: -30, b: -24 },   // 1: Light-blue Special agile
        { r: -30, g: -30, b: -18 },   // 2: Light-blue
        { r: -30, g: -30, b: -18 },   // 3: Light-blue
        { r: -24, g: 9, b: -24 },     // 4: Green
        { r: 30, g: -9, b: -36 },     // 5: Critical (golden)
        { r: -36, g: -30, b: 18 },    // 6: Heavy-blue
        { r: 36, g: 36, b: 36 },      // 7: White
        { r: 18, g: -6, b: 18 },      // 8: Violet
        { r: 24, g: -18, b: -24 },    // 9: Heavy-Red
        { r: -24, g: -24, b: -24 },   // 10: Black
        { r: -18, g: -18, b: 0 },     // 11: Knight
        { r: -6, g: -18, b: -18 },    // 12: Black <-> Red StormBringer
        { r: 24, g: 24, b: 12 },      // 13: White <-> Yellow
        { r: -12, g: -30, b: -6 },    // 14: Blue <-> Red
        { r: 15, g: 15, b: -12 }      // 15: Golden special weapon
    ];

    static HAIR_TINT_INDEX = 0;
    static WEAPON_TINT_INDEX = 1;
    static ARMOR_TINT_INDEX = 2;
}
