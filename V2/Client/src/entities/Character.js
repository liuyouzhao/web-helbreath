/**
 * Character Entity for Helbreath Web Client
 * Handles player and NPC character rendering
 * Based on C++ Game.cpp character sprite system
 */

class Character {
    constructor(id, name, type, gender, skin) {
        this.id = id;
        this.name = name;
        this.type = type;     // 'player' or 'npc'
        this.gender = gender; // 'male' or 'female'
        this.skin = skin;     // 'black', 'white', 'yellow'
        
        // Position
        this.x = 0;
        this.y = 0;
        this.direction = 4; // 0-7 (8 directions)
        
        // Guild info
        this.profile = '';
        this.location = '';
        this.guildName = 'NONE';
        this.guildGUID = -1;
        this.guildRank = -1;
        

        this.mode = 'idle';   // 'idle', 'walking', 'running', 'attacking', 'casting', 'dying', 'dead'
        
        // Stats
        this.level = 1;
        this.exp = 0;
        this.hp = 100;
        this.maxHp = 100;
        this.mp = 50;
        this.maxMp = 50;
        this.sp = 50;
        this.maxSp = 50;
        
        // Attributes
        this.str = 10;
        this.int = 10;
        this.vit = 10;
        this.dex = 10;
        this.mag = 10;
        this.chr = 10;
        this.luck = 10;
        
        // Additional data
        this.mapName = '';
        this.items = [];
        
        // Appearance values (bitfields encoding equipment)
        this.appr1 = 0;
        this.appr2 = 0;
        this.appr3 = 0;
        this.appr4 = 0;
        this.apprColor = 0;
        
        // Decoded equipment (will be set by EquipmentSystem)
        this.equipment = {
            hairStyle: 1,    // Default hairstyle  
            hairColor: 0,
            underwear: 0,
            armor: 0,        // No armor
            weapon: 0,       // No weapon
            helm: 0,         // No helm
            leggings: 0,
            boots: 0,
            shield: 0,
            mantle: 0,
            arms: 0
        };
        
        // Equipment colors
        this.equipmentColors = {};
        
        // Equipment sprite indices (calculated per frame based on direction)
        this.equipmentIndices = null;
    }
    
    /**
     * Get numeric owner type for C++ compatibility
     * Based on Game.cpp owner types:
     * 1 = Black Male, 2 = White Male, 3 = Yellow Male
     * 4 = Black Female, 5 = White Female, 6 = Yellow Female
     */
    getOwnerType() {
        const skinOffset = this.skin === 'black' ? 0 : (this.skin === 'white' ? 1 : 2);
        const genderOffset = this.gender === 'male' ? 0 : 3;
        return 1 + genderOffset + skinOffset;
    }
    
    
    
    /**
     * Update character state
     * @param {number} deltaTime - Time since last update in ms
     * Note: Animation update handled by CharacterSynchronizer
     */
    update(deltaTime) {
        // Character-specific logic here (movement, etc.)
        // Animation is updated separately by synchronizer
    }
    
    /**
     * Set mode (just sets mode string)
     * Synchronizer will sync to animation
     * @param {string} mode - Animation mode ('idle', 'walking', 'running', etc.)
     */
    setMode(mode) {
        this.mode = mode;
    }
    
    
    /**
     * Set character position
     */
    setPosition(x, y) {
        this.x = x;
        this.y = y;
    }
    
    /**
     * Set character direction (0-7)
     */
    setDirection(dir) {
        this.direction = Math.max(0, Math.min(7, dir));
    }

}

// Character directions (8-way)
Character.DIRECTIONS = {
    SOUTH: 0,
    SOUTH_WEST: 1,
    WEST: 2,
    NORTH_WEST: 3,
    NORTH: 4,
    NORTH_EAST: 5,
    EAST: 6,
    SOUTH_EAST: 7
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Character;
}

