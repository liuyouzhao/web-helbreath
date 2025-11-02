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
                // Weapons - Female Swords (Wsw.pak) - Types 1-12
                weaponsSwordFemale: {
                    pakName: 'Wsw.pak',
                    baseId: 13000,  // DEF_SPRID_WEAPON_W
                    startType: 1,
                    types: 12,
                    framesPerType: 56,
                    spacing: 64
                },
                
                // Weapons - Female Axes (WAxe1-6.pak) - Types 20-26
                weaponsAxeFemale: [
                    { pakName: 'WAxe1.pak', type: 20, framesPerType: 56 },
                    { pakName: 'WAxe2.pak', type: 21, framesPerType: 56 },
                    { pakName: 'WAxe3.pak', type: 22, framesPerType: 56 },
                    { pakName: 'WAxe4.pak', type: 23, framesPerType: 56 },
                    { pakName: 'WAxe5.pak', type: 24, framesPerType: 56 },
                    { pakName: 'WAxe6.pak', type: 26, framesPerType: 56 }
                ],
                
                // Weapons - Female Hammers (WHammer.pak, etc.) - Types 30-32
                weaponsHammerFemale: [
                    { pakName: 'WHammer.pak', type: 30, framesPerType: 56 },
                    { pakName: 'WBHammer.pak', type: 31, framesPerType: 56 },
                    { pakName: 'WBabHammer.pak', type: 32, framesPerType: 56 }
                ],
                
                // Weapons - Female Wands/Staves - Types 34-37
                weaponsWandFemale: [
                    { pakName: 'WBerserkWand.pak', type: 34, framesPerType: 56 },
                    { pakName: 'WStaff1.pak', type: 35, framesPerType: 56 },
                    { pakName: 'WStaff3.pak', type: 37, framesPerType: 56 }
                ],
                
                // Weapons - Female Bows (Wbo.pak) - Types 40-41
                weaponsBowFemale: {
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
    /**
     * Get all weapon PAK names
     * @returns {Array<string>} - Array of PAK file names
     */
    getWeaponPakNames() {
        return [
            // Male weapons
            'Msw.pak', 'MAxe1.pak', 'MAxe2.pak', 'MAxe3.pak', 'MAxe4.pak', 'MAxe5.pak', 'MAxe6.pak',
            'MHammer.pak', 'MBHammer.pak', 'MBabHammer.pak',
            'MBerserkWand.pak', 'MStaff1.pak', 'MStaff3.pak',
            'Mbo.pak',
            // Female weapons
            'Wsw.pak', 'WAxe1.pak', 'WAxe2.pak', 'WAxe3.pak', 'WAxe4.pak', 'WAxe5.pak', 'WAxe6.pak',
            'WHammer.pak', 'WBHammer.pak', 'WBabHammer.pak',
            'WBerserkWand.pak', 'WStaff1.pak', 'WStaff3.pak',
            'Wbo.pak'
        ];
    }
    
    /**
     * Get weapon mapping info
     * @param {string} gender - "male" or "female"
     * @param {number} weaponType - Weapon type ID
     * @returns {Object|null} - {pakName, startType, framesPerType}
     */
    getWeaponMapping(gender, weaponType) {
        const prefix = gender === 'male' ? 'M' : 'W';
        
        // Swords (1-15)
        if (weaponType >= 1 && weaponType <= 12) {
            return { pakName: `${prefix}sw.pak`, startType: 1, framesPerType: 56 };
        }
        else if (weaponType === 13) return { pakName: `${prefix}sw2.pak`, startType: 13, framesPerType: 56 };
        else if (weaponType === 14) return { pakName: `${prefix}sw3.pak`, startType: 14, framesPerType: 56 };
        else if (weaponType === 15) return { pakName: `${prefix}swx.pak`, startType: 15, framesPerType: 56 };
        // Axes (20-26)
        else if (weaponType === 20) return { pakName: `${prefix}Axe1.pak`, startType: 20, framesPerType: 56 };
        else if (weaponType === 21) return { pakName: `${prefix}Axe2.pak`, startType: 21, framesPerType: 56 };
        else if (weaponType === 22) return { pakName: `${prefix}Axe3.pak`, startType: 22, framesPerType: 56 };
        else if (weaponType === 23) return { pakName: `${prefix}Axe4.pak`, startType: 23, framesPerType: 56 };
        else if (weaponType === 24) return { pakName: `${prefix}Axe5.pak`, startType: 24, framesPerType: 56 };
        else if (weaponType === 25) return { pakName: `${prefix}PickAxe1.pak`, startType: 25, framesPerType: 56 };
        else if (weaponType === 26) return { pakName: `${prefix}Axe6.pak`, startType: 26, framesPerType: 56 };
        // Hammers (30-32)
        else if (weaponType === 30) return { pakName: `${prefix}Hammer.pak`, startType: 30, framesPerType: 56 };
        else if (weaponType === 31) return { pakName: `${prefix}BHammer.pak`, startType: 31, framesPerType: 56 };
        else if (weaponType === 32) return { pakName: `${prefix}BabHammer.pak`, startType: 32, framesPerType: 56 };
        // Special Weapons (33-39)
        else if (weaponType === 33) return { pakName: `${prefix}BShadowSword.pak`, startType: 33, framesPerType: 56 };
        else if (weaponType === 39) return { pakName: `${prefix}LightBlade.pak`, startType: 39, framesPerType: 56 };
        // Wands/Staves (34-38)
        else if (weaponType === 34) return { pakName: `${prefix}BerserkWand.pak`, startType: 34, framesPerType: 56 };
        else if (weaponType === 35) return { pakName: `${prefix}Staff1.pak`, startType: 35, framesPerType: 56 };
        else if (weaponType === 36) return { pakName: `${prefix}Staff2.pak`, startType: 36, framesPerType: 56 };
        else if (weaponType === 37) return { pakName: `${prefix}Staff3.pak`, startType: 37, framesPerType: 56 };
        else if (weaponType === 38) return { pakName: `${prefix}ReMagicWand.pak`, startType: 38, framesPerType: 56 };
        // Bows (40-44)
        else if (weaponType >= 40 && weaponType <= 41) {
            return { pakName: `${prefix}bo.pak`, startType: 40, framesPerType: 56 };
        }
        else if (weaponType === 42) return { pakName: `${prefix}FireBow.pak`, startType: 42, framesPerType: 56 };
        else if (weaponType === 43) return { pakName: `${prefix}DirectBow.pak`, startType: 43, framesPerType: 56 };
        else if (weaponType === 44) return { pakName: `${prefix}StormBringer.pak`, startType: 44, framesPerType: 56 };
        // Kloness Weapons (45-48)
        else if (weaponType === 45) return { pakName: `${prefix}KlonessAxe.pak`, startType: 45, framesPerType: 56 };
        else if (weaponType === 46) return { pakName: `${prefix}KlonessBlade.pak`, startType: 46, framesPerType: 56 };
        else if (weaponType === 47) return { pakName: `${prefix}KlonessWand.pak`, startType: 47, framesPerType: 56 };
        else if (weaponType === 48) return { pakName: `${prefix}KlonessAstock.pak`, startType: 48, framesPerType: 56 };
        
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

