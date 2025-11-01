/**
 * Character Loader for Helbreath Web Client
 * Parses character .txt files from server format
 */

class CharacterLoader {
    constructor() {
        this.characterCache = new Map();
    }
    
    /**
     * Load a character from a .txt file
     * @param {string} characterPath - Path to character .txt file
     * @returns {Promise<Character>}
     */
    async loadCharacter(characterPath) {
        // Check cache
        if (this.characterCache.has(characterPath)) {
            return this.characterCache.get(characterPath);
        }
        
        HBUtils.log(`Loading character: ${characterPath}`);
        
        try {
            const response = await fetch(characterPath);
            if (!response.ok) {
                throw new Error(`Failed to load character file: ${characterPath}`);
            }
            
            const text = await response.text();
            const characterData = this.parseCharacterFile(text);
            
            // Create Character instance
            const character = this.createCharacterFromData(characterData);
            
            this.characterCache.set(characterPath, character);
            
            HBUtils.log(`✅ Loaded character: ${character.name} (Level ${characterData.level})`);
            
            return character;
            
        } catch (error) {
            HBUtils.log(`Failed to load character: ${error.message}`, 'error');
            throw error;
        }
    }
    
    /**
     * Parse character file content
     * @param {string} text - Character file content
     * @returns {Object} - Parsed character data
     */
    parseCharacterFile(text) {
        const data = {
            name: '',
            account: '',
            profile: '',
            location: '',
            guildName: '',
            guildGUID: -1,
            guildRank: -1,
            mapName: '',
            x: 0,
            y: 0,
            hp: 100,
            mp: 50,
            sp: 50,
            maxHp: 100,
            maxMp: 50,
            maxSp: 50,
            level: 1,
            exp: 0,
            str: 10,
            int: 10,
            vit: 10,
            dex: 10,
            mag: 10,
            chr: 10,
            luck: 10,
            sex: 1,      // 1=male, 2=female
            skin: 1,     // 1=black, 2=white, 3=yellow
            hairstyle: 1,
            haircolor: 1,
            items: [],
            equippedItems: '',
            magic: '',
            skills: ''
        };
        
        const lines = text.split('\n');
        
        for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('[')) continue;
            
            // Parse key = value pairs (handle spaces around =)
            const eqIndex = trimmed.indexOf('=');
            if (eqIndex === -1) continue;
            
            const key = trimmed.substring(0, eqIndex).trim();
            const value = trimmed.substring(eqIndex + 1).trim();
            
            switch (key) {
                case 'character-name':
                    data.name = value;
                    break;
                case 'account-name':
                    data.account = value;
                    break;
                case 'character-profile':
                    data.profile = value;
                    break;
                case 'character-location':
                    data.location = value;
                    break;
                case 'character-guild-name':
                    data.guildName = value;
                    break;
                case 'character-guild-GUID':
                    data.guildGUID = parseInt(value) || -1;
                    break;
                case 'character-guild-rank':
                    data.guildRank = parseInt(value) || -1;
                    break;
                case 'character-loc-map':
                    data.mapName = value.toUpperCase();
                    break;
                case 'character-loc-x':
                    data.x = parseInt(value) || 0;
                    break;
                case 'character-loc-y':
                    data.y = parseInt(value) || 0;
                    break;
                case 'character-HP':
                    data.hp = parseInt(value) || 100;
                    data.maxHp = data.hp; // Assume full health on load
                    break;
                case 'character-MP':
                    data.mp = parseInt(value) || 50;
                    data.maxMp = data.mp;
                    break;
                case 'character-SP':
                    data.sp = parseInt(value) || 50;
                    data.maxSp = data.sp;
                    break;
                case 'character-LEVEL':
                    data.level = parseInt(value) || 1;
                    break;
                case 'character-EXP':
                    data.exp = parseInt(value) || 0;
                    break;
                case 'character-STR':
                    data.str = parseInt(value) || 10;
                    break;
                case 'character-INT':
                    data.int = parseInt(value) || 10;
                    break;
                case 'character-VIT':
                    data.vit = parseInt(value) || 10;
                    break;
                case 'character-DEX':
                    data.dex = parseInt(value) || 10;
                    break;
                case 'character-MAG':
                    data.mag = parseInt(value) || 10;
                    break;
                case 'character-CHARISMA':
                    data.chr = parseInt(value) || 10;
                    break;
                case 'character-LUCK':
                    data.luck = parseInt(value) || 10;
                    break;
                case 'sex-status':
                    data.sex = parseInt(value) || 1;
                    break;
                case 'skin-status':
                    data.skin = parseInt(value) || 1;
                    break;
                case 'hairstyle-status':
                    data.hairstyle = parseInt(value) || 1;
                    break;
                case 'haircolor-status':
                    data.haircolor = parseInt(value) || 1;
                    break;
                case 'item-equip-status':
                    data.equippedItems = value.trim();
                    break;
                case 'magic-mastery':
                    data.magic = value.trim();
                    break;
                case 'skill-mastery':
                    data.skills = value;
                    break;
                case 'appr1':
                    data.appr1 = parseInt(value) || 0;
                    console.log(`✓ Parsed appr1: "${value}" -> ${data.appr1}`);
                    break;
                case 'appr2':
                    data.appr2 = parseInt(value) || 0;
                    console.log(`✓ Parsed appr2: "${value}" -> ${data.appr2}`);
                    break;
                case 'appr3':
                    data.appr3 = parseInt(value) || 0;
                    console.log(`✓ Parsed appr3: "${value}" -> ${data.appr3}`);
                    break;
                case 'appr4':
                    data.appr4 = parseInt(value) || 0;
                    console.log(`✓ Parsed appr4: "${value}" -> ${data.appr4}`);
                    break;
                case 'appr-color':
                    data.apprColor = parseInt(value) || 0;
                    console.log(`✓ Parsed appr-color: "${value}" -> ${data.apprColor}`);
                    break;
                case 'character-item':
                    // Parse item entry
                    const itemParts = value.split(/\s+/);
                    if (itemParts.length > 0) {
                        data.items.push({
                            name: itemParts[0],
                            count: parseInt(itemParts[1]) || 1
                        });
                    }
                    break;
                default:
                    // Log unmatched keys to help debug
                    if (key.startsWith('appr')) {
                        console.warn(`Unmatched appr key: "${key}" = "${value}"`);
                    }
                    break;
            }
        }
        
        return data;
    }
    
    /**
     * Create a Character instance from parsed data
     * @param {Object} data - Parsed character data
     * @returns {Character}
     */
    createCharacterFromData(data) {
        // Convert sex/skin codes to readable values
        const gender = data.sex === 1 ? 'male' : 'female';
        const skinMap = { 1: 'black', 2: 'white', 3: 'yellow' };
        const skin = skinMap[data.skin] || 'white';
        
        // Create character
        const character = new Character(
            data.name,           // Use name as ID for now
            data.name,
            'player',
            gender,
            skin
        );
        
        // Set stats
        character.level = data.level;
        character.hp = data.hp;
        character.maxHp = data.maxHp;
        character.mp = data.mp;
        character.maxMp = data.maxMp;
        character.exp = data.exp;
        
        // Set stats
        character.str = data.str;
        character.int = data.int;
        character.vit = data.vit;
        character.dex = data.dex;
        character.mag = data.mag;
        character.chr = data.chr;
        character.luck = data.luck;
        
        // Set position (convert from tiles to pixels)
        character.setPosition(data.x * 32, data.y * 32);
        
        // Store additional data
        character.mapName = data.mapName;
        character.items = data.items;
        character.profile = data.profile;
        character.location = data.location;
        character.guildName = data.guildName;
        character.guildGUID = data.guildGUID;
        character.guildRank = data.guildRank;
        
        // Store raw appearance values (will be decoded per-frame during rendering)
        character.appr1 = data.appr1 || 0;
        character.appr2 = data.appr2 || 0;
        character.appr3 = data.appr3 || 0;
        character.appr4 = data.appr4 || 0;
        character.apprColor = data.apprColor || 0;
        
        console.log(`Stored on character: appr1=${character.appr1}, appr2=${character.appr2}, appr3=${character.appr3}, appr4=${character.appr4}, apprColor=${character.apprColor}`);
        
        // Decode basic equipment info for UI display
        if (typeof EquipmentSystem !== 'undefined') {
            const equipSystem = new EquipmentSystem();
            
            // Extract basic equipment info from appr values
            character.equipment.hairStyle = (character.appr1 & 0x0F00) >> 8;
            character.equipment.hairColor = (character.appr1 & 0x00F0) >> 4;
            character.equipment.underwear = (character.appr1 & 0x000F);
            character.equipment.weapon = (character.appr2 & 0x0FF0) >> 4;
            character.equipment.shield = (character.appr2 & 0x000F);
            character.equipment.armor = (character.appr3 & 0xF000) >> 12;
            character.equipment.helm = (character.appr3 & 0x00F0) >> 4;
            character.equipment.arms = (character.appr3 & 0x000F);
            character.equipment.leggings = (character.appr3 & 0x0F00) >> 8;
            character.equipment.boots = (character.appr4 & 0xF000) >> 12;
            character.equipment.mantle = (character.appr4 & 0x0F00) >> 8;
            
            // Decode colors
            character.equipmentColors = equipSystem.decodeApprColor(character.apprColor);
            
            HBUtils.log(`Equipment: weapon=${character.equipment.weapon}, armor=${character.equipment.armor}, helm=${character.equipment.helm}, arms=${character.equipment.arms}, pants=${character.equipment.leggings}, boots=${character.equipment.boots}, mantle=${character.equipment.mantle}, shield=${character.equipment.shield}`);
            HBUtils.log(`  Hair: style=${character.equipment.hairStyle}, color=${character.equipment.hairColor}, Underwear: ${character.equipment.underwear}`);
        }
        
        return character;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CharacterLoader;
}

