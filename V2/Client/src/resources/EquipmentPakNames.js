/**
 * Equipment Item ID to PAK File Name Mapping
 * Based on Sources/Client/Game.cpp lines 3450-3770
 * 
 * Maps equipment type IDs to their specific PAK file names
 */

class EquipmentPakNames {
    constructor() {
        // Male Body Armor - Type to PAK name
        this.maleArmor = {
            1: 'MLArmor',
            2: 'MCMail',
            3: 'MSMail',
            4: 'MPMail',
            5: 'Mtunic',
            6: 'MRobe1',
            7: 'MSanta',
            8: 'MHPMail1',
            9: 'MHPMail2',
            10: 'MHRobe1',
            11: 'MHRobe2',
            13: 'MHRobe3',
            14: 'MHPMail3'
        };
        
        // Female Body Armor
        this.femaleArmor = {
            1: 'WBodice1',
            2: 'WBodice2',
            3: 'WLArmor',
            4: 'WCMail',
            5: 'WSMail',
            6: 'WPMail',
            7: 'WRobe1',
            8: 'WSanta',
            9: 'WHPMail1',
            10: 'WHPMail2',
            11: 'WHRobe1',
            12: 'WHRobe2',
            13: 'WHRobe3',
            14: 'WHPMail3'
        };
        
        // Male Arms/Berk
        this.maleArms = {
            1: 'MShirt',
            2: 'MHauberk',
            3: 'MHHauberk1',
            4: 'MHHauberk2',
            6: 'MHHauberk3' // Executor
        };
        
        // Female Arms/Berk
        this.femaleArms = {
            1: 'WChemiss',
            2: 'WShirt',
            3: 'WHauberk',
            4: 'WHHauberk1',
            5: 'WHHauberk2',
            6: 'WHHauberk3' // Executor
        };
        
        // Male Pants/Leggings
        this.malePants = {
            1: 'MTrouser',
            2: 'MHTrouser',
            3: 'MCHoses',
            4: 'MLeggings',
            5: 'MHLeggings1',
            6: 'MHLeggings2',
            8: 'MHLeggings3' // Executor
        };
        
        // Female Pants/Leggings (C++ line 3649-3655)
        this.femalePants = {
            1: 'WSkirt',       // Type 1
            2: 'WTrouser',     // Type 2
            3: 'WHTrouser',    // Type 3
            4: 'WCHoses',      // Type 4
            5: 'WLeggings',    // Type 5
            6: 'WHLeggings1',  // Type 6
            7: 'WHLeggings2',  // Type 7
            8: 'WHLeggings3'   // Type 8 (Executor)
        };
        
        // Male Boots
        this.maleBoots = {
            1: 'MShoes',
            2: 'MLBoots'
        };
        
        // Female Boots
        this.femaleBoots = {
            1: 'WShoes',
            2: 'WLBoots'
        };
        
        // Male Helms
        this.maleHelms = {
            1: 'MHelm1',
            2: 'MHelm2',
            3: 'MHelm3',
            4: 'MHelm4',
            5: 'NMHelm1',
            6: 'NMHelm2',
            7: 'NMHelm3',
            8: 'NMHelm4',
            9: 'MHHelm1',
            10: 'MHHelm2',
            11: 'MHCap1',
            12: 'MHCap2',
            13: 'MHHelm3' // Executor
        };
        
        // Female Helms
        this.femaleHelms = {
            1: 'WHelm1',
            2: 'WHCap1',
            3: 'WHCap2',
            4: 'WHelm4',
            5: 'NWHelm1',
            6: 'NWHelm2',
            7: 'NWHelm3',
            8: 'NWHelm4',
            9: 'WHHelm1',
            10: 'WHHelm2',
            13: 'WHHelm3' // Executor
        };
        
        // Male Mantles
        this.maleMantles = {
            1: 'Mmantle01',
            2: 'Mmantle02',
            3: 'Mmantle03',
            4: 'Mmantle04',
            5: 'Mmantle05',
            6: 'Mmantle06'
        };
        
        // Female Mantles
        this.femaleMantles = {
            1: 'Wmantle01',
            2: 'Wmantle02',
            3: 'Wmantle03',
            4: 'Wmantle04',
            5: 'Wmantle05',
            6: 'Wmantle06'
        };
    }
    
    /**
     * Get PAK name for equipment item
     * Returns null if equipment uses generic PAK (like Msh.pak, Msw.pak)
     */
    getPakName(slot, itemType, isMale) {
        const genderMaps = {
            armor: isMale ? this.maleArmor : this.femaleArmor,
            arms: isMale ? this.maleArms : this.femaleArms,
            pants: isMale ? this.malePants : this.femalePants,
            boots: isMale ? this.maleBoots : this.femaleBoots,
            helm: isMale ? this.maleHelms : this.femaleHelms,
            mantle: isMale ? this.maleMantles : this.femaleMantles
        };
        
        const map = genderMaps[slot];
        return map ? map[itemType] : null;
    }
}

// Export singleton
if (typeof window !== 'undefined') {
    window.EQUIPMENT_PAK_NAMES = new EquipmentPakNames();
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = EquipmentPakNames;
}

