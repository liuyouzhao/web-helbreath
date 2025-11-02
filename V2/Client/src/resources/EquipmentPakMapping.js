/**
 * Equipment PAK File Mapping for Helbreath Web Client
 * Based on Sources/Client/Game.cpp equipment loading (lines 3421-3770)
 * 
 * Equipment PAK files have a different structure than tile/object PAKs:
 * - Hair, Underwear, Weapons, Shields: Loaded in loops
 * - Armor, Helms, Mantles: Loaded via MakeSprite individual calls
 * 
 * Each equipment type uses a specific frame count:
 * - Hair/Underwear: 12 frames per type, 15 sprite ID spacing
 * - Weapons: 56 frames per type, 64 sprite ID spacing
 * - Shields: 7 frames per type, 8 sprite ID spacing
 * - Other equipment: 12 frames per type, 15 sprite ID spacing
 */

class EquipmentPakMapping {
    constructor() {
        // ================================================================
        // UNDERWEAR SPRITES
        // ================================================================
        // From Sources/Client/SpriteID.h:
        // DEF_SPRID_UNDIES_M = 1400
        // DEF_SPRID_UNDIES_W = 11400
        // From Sources/Client/Game.cpp lines 3421-3432 and 3602-3613:
        // Male underwear: Mpt.pak loads 12 sprites × 8 poses = 96 sprites
        // Female underwear: Wpt.pak loads 12 sprites × 8 poses = 96 sprites
        this.underwearMapping = [
            { pakName: 'Mpt.pak', startId: 1400, count: 96, type: 'underwear',
              gender: 'male', maxStyles: 16, directions: 8, poses: 12 },
            { pakName: 'Wpt.pak', startId: 11400, count: 96, type: 'underwear',
              gender: 'female', maxStyles: 16, directions: 8, poses: 12 }
        ];
        
        // Equipment PAK files mapped by type
        this.equipment = {
            // MALE EQUIPMENT
            male: {
                
                // Weapons - Swords (Msw.pak) - 12 sword types, 56 frames each
                weaponsSword: {
                    pakName: 'Msw.pak',
                    baseId: 3000,  // DEF_SPRID_WEAPON_M
                    startType: 1,
                    types: 12,
                    framesPerType: 56,
                    spacing: 64
                },
                
                // Weapons - Bows (Mbo.pak)
                weaponsBow: {
                    pakName: 'Mbo.pak',
                    baseId: 3000 + (64 * 40),  // Bow starts at weapon type 40
                    startType: 40,
                    types: 2,
                    framesPerType: 56,
                    spacing: 64
                },
                
                // Shields (Msh.pak) - 9 shield types, 7 frames each
                shields: {
                    pakName: 'Msh.pak',
                    baseId: 6500,  // DEF_SPRID_SHIELD_M
                    startType: 1,
                    types: 9,
                    framesPerType: 7,
                    spacing: 8
                },
                
                // Body Armor (various PAKs via MakeSprite)
                armor: [
                    { name: 'MLArmor', id: 1800 + 15*1 },
                    { name: 'MCMail', id: 1800 + 15*2 },
                    { name: 'MSMail', id: 1800 + 15*3 },
                    { name: 'MPMail', id: 1800 + 15*4 },
                    { name: 'Mtunic', id: 1800 + 15*5 },
                    { name: 'MRobe1', id: 1800 + 15*6 },
                    { name: 'MSanta', id: 1800 + 15*7 },
                    { name: 'MHPMail1', id: 1800 + 15*8 },
                    { name: 'MHPMail2', id: 1800 + 15*9 },
                    { name: 'MHRobe1', id: 1800 + 15*10 },
                    { name: 'MHRobe2', id: 1800 + 15*11 },
                    { name: 'MHRobe3', id: 1800 + 15*13 },
                    { name: 'MHPMail3', id: 1800 + 15*14 },
                    { name: 'MLArmor', id: 1800 + 15*15 }
                ],
                
                // Berks/Hauberks (under-armor)
                berks: [
                    { name: 'MShirt', id: 2100 + 15*1 },
                    { name: 'MHauberk', id: 2100 + 15*2 },
                    { name: 'MHHauberk1', id: 2100 + 15*3 },
                    { name: 'MHHauberk2', id: 2100 + 15*4 },
                    { name: 'MHHauberk3', id: 2100 + 15*6 }
                ],
                
                // Leggings
                leggings: [
                    { name: 'MTrouser', id: 2300 + 15*1 },
                    { name: 'MHTrouser', id: 2300 + 15*2 },
                    { name: 'MCHoses', id: 2300 + 15*3 },
                    { name: 'MLeggings', id: 2300 + 15*4 },
                    { name: 'MHLeggings1', id: 2300 + 15*5 },
                    { name: 'MHLeggings2', id: 2300 + 15*6 },
                    { name: 'MHLeggings3', id: 2300 + 15*8 }
                ],
                
                // Boots
                boots: [
                    { name: 'MShoes', id: 2500 + 15*1 },
                    { name: 'MLBoots', id: 2500 + 15*2 }
                ],
                
                // Mantles/Capes
                mantles: [
                    { name: 'Mmantle01', id: 2600 + 15*1 },
                    { name: 'Mmantle02', id: 2600 + 15*2 },
                    { name: 'Mmantle03', id: 2600 + 15*3 },
                    { name: 'Mmantle04', id: 2600 + 15*4 },
                    { name: 'Mmantle05', id: 2600 + 15*5 },
                    { name: 'Mmantle06', id: 2600 + 15*6 }
                ],
                
                // Helms
                helms: [
                    { name: 'MHelm1', id: 2750 + 15*1 },
                    { name: 'MHelm2', id: 2750 + 15*2 },
                    { name: 'MHelm3', id: 2750 + 15*3 },
                    { name: 'MHelm4', id: 2750 + 15*4 },
                    { name: 'NMHelm1', id: 2750 + 15*5 },
                    { name: 'NMHelm2', id: 2750 + 15*6 },
                    { name: 'NMHelm3', id: 2750 + 15*7 },
                    { name: 'NMHelm4', id: 2750 + 15*8 },
                    { name: 'MHHelm1', id: 2750 + 15*9 },
                    { name: 'MHHelm2', id: 2750 + 15*10 },
                    { name: 'MHCap1', id: 2750 + 15*11 },
                    { name: 'MHCap2', id: 2750 + 15*12 },
                    { name: 'MHHelm3', id: 2750 + 15*13 }
                ]
            },
            
            // FEMALE EQUIPMENT
            female: {
                // Weapons - Swords (Wsw.pak)
                weaponsSword: {
                    pakName: 'Wsw.pak',
                    baseId: 13000,  // DEF_SPRID_WEAPON_W
                    startType: 1,
                    types: 12,
                    framesPerType: 56,
                    spacing: 64
                },
                
                // Weapons - Bows (Wbo.pak)
                weaponsBow: {
                    pakName: 'Wbo.pak',
                    baseId: 13000 + (64 * 40),
                    startType: 40,
                    types: 2,
                    framesPerType: 56,
                    spacing: 64
                },
                
                // Shields (Wsh.pak)
                shields: {
                    pakName: 'Wsh.pak',
                    baseId: 16500,  // DEF_SPRID_SHIELD_W
                    startType: 1,
                    types: 9,
                    framesPerType: 7,
                    spacing: 8
                },
                
                // Body Armor
                armor: [
                    { name: 'WBodice1', id: 11800 + 15*1 },
                    { name: 'WBodice2', id: 11800 + 15*2 },
                    { name: 'WLArmor', id: 11800 + 15*3 },
                    { name: 'WCMail', id: 11800 + 15*4 },
                    { name: 'WSMail', id: 11800 + 15*5 },
                    { name: 'WPMail', id: 11800 + 15*6 },
                    { name: 'Wtunic', id: 11800 + 15*7 },
                    { name: 'WHPMail1', id: 11800 + 15*8 },
                    { name: 'WHPMail2', id: 11800 + 15*9 },
                    { name: 'WHRobe1', id: 11800 + 15*10 },
                    { name: 'WHRobe2', id: 11800 + 15*11 },
                    { name: 'WHRobe3', id: 11800 + 15*13 },
                    { name: 'WHPMail3', id: 11800 + 15*14 }
                ],
                
                // Similar mappings for female berks, leggings, boots, mantles, helms...
                // (abbreviated for brevity)
            }
        };
    }
    
    /**
     * Get all PAK file names needed for equipment
     * @param {string} gender - 'male' or 'female'
     * @returns {Array<string>} - List of PAK file names
     */
    getEquipmentPakNames(gender) {
        const genderEquip = this.equipment[gender];
        if (!genderEquip) return [];
        
        const pakNames = [];
        
        // Add PAK files that are loaded in loops
        if (genderEquip.hair) pakNames.push(genderEquip.hair.pakName);
        if (genderEquip.underwear) pakNames.push(genderEquip.underwear.pakName);
        if (genderEquip.weaponsSword) pakNames.push(genderEquip.weaponsSword.pakName);
        if (genderEquip.weaponsBow) pakNames.push(genderEquip.weaponsBow.pakName);
        if (genderEquip.shields) pakNames.push(genderEquip.shields.pakName);
        
        // Equipment loaded via MakeSprite uses individual PAK files named after the item
        // These will be loaded on-demand
        
        return pakNames;
    }
    
    /**
     * Get PAK info for an underwear sprite ID
     * @param {number} spriteId - Game sprite ID
     * @returns {Object|null} - { pakName, startId, endId, pakIndex, gender, ... }
     */
    getUnderwearPakInfo(spriteId) {
        for (const map of this.underwearMapping) {
            const endId = map.startId + map.count - 1;
            if (spriteId >= map.startId && spriteId <= endId) {
                return {
                    ...map,
                    endId: endId,
                    pakIndex: spriteId - map.startId
                };
            }
        }
        return null;
    }
    
    /**
     * Get all underwear PAK names
     * @returns {string[]}
     */
    getUnderwearPakNames() {
        return this.underwearMapping.map(m => m.pakName);
    }
    
    /**
     * Get underwear mapping by gender
     * @param {string} gender - "male" or "female"
     * @returns {Object|null} - Full mapping object with metadata
     */
    getUnderwearMapping(gender) {
        return this.underwearMapping.find(m => m.gender === gender) || null;
    }
    
    /**
     * Get weapon PAK names
     * @returns {Array<string>}
     */
    getWeaponPakNames() {
        return ['Msw.pak', 'Mbo.pak'];  // Male swords and bows (TODO: female weapons)
    }
    
    /**
     * Get weapon mapping info
     * @param {number} weaponType - Weapon type ID
     * @returns {Object|null} - {pakName, startType, framesPerType}
     */
    getWeaponMapping(weaponType) {
        if (weaponType >= 1 && weaponType <= 12) {
            return { pakName: 'Msw.pak', startType: 1, framesPerType: 56 };
        } else if (weaponType >= 40 && weaponType <= 41) {
            return { pakName: 'Mbo.pak', startType: 40, framesPerType: 56 };
        }
        return null;
    }
}

// Export singleton instance
if (typeof window !== 'undefined') {
    window.EQUIPMENT_PAK_MAPPING = new EquipmentPakMapping();
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EquipmentPakMapping;
}

