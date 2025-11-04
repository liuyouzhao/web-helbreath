/**
 * CharacterRandomGenerator for Helbreath Web Client
 * Generates random character configurations with valid equipment and colors
 * References Game.cpp for valid equipment combinations
 */

class CharacterRandomGenerator {
    constructor() {
        // Valid equipment IDs based on Game.cpp and EquipmentPakNames.js
        
        // Male equipment ranges
        this.maleEquipment = {
            bodyArmor: [1, 2, 3, 4, 5],  // Leather, Chain, Scale, Plate, Hauberk
            helmet: [1, 2, 3, 4, 9, 10, 11, 12],  // Helm 1-4, Heavy Helms
            mantle: [1, 2, 3, 4, 5, 6],  // Mantle 1-6
            legs: [1, 4],  // Trousers, Leggings
            boots: [2],  // Leather Boots
            shirt: [1, 2],  // Shirt, Hauberk
            weapon: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 
                     21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39],
            shield: [1, 2, 3, 4, 5, 6, 7, 8, 9]  // 9 shield types (excluding blacklisted ones)
        };
        
        // Female equipment ranges
        this.femaleEquipment = {
            bodyArmor: [1, 2, 3, 4, 5, 6, 7],  // Bodice 1-2, Leather, Chain, Scale, Plate, Hauberk
            helmet: [1, 4, 11, 12],  // Helm 1, 4, Heavy Caps
            mantle: [1, 2, 3, 4, 5, 6],  // Mantle 1-6
            legs: [1, 4, 5],  // Trousers, Leggings, Skirt
            boots: [2],  // Leather Boots
            shirt: [1, 2, 3],  // Chemiss, Shirt, Hauberk
            weapon: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
                     21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41],
            shield: [1, 2, 3, 4, 5, 6, 7, 8, 9]  // 9 shield types (excluding blacklisted ones)
        };
        
        // Hair styles (0-7)
        this.hairStyles = [1, 2, 3, 4, 5, 6, 7];
        
        // Underwear styles (0-7)
        this.underwearStyles = [0, 1, 2, 3, 4, 5, 6, 7];
        
        // Skin colors
        this.skins = ['black', 'white', 'yellow'];
        
        // Color indices (1-15, 0 means no color)
        this.colorIndices = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
        
        // Hair colors (0-15)
        this.hairColors = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];
    }
    
    /**
     * Generate a random character with valid equipment
     * @param {Object} options - Generation options
     * @param {string} options.gender - Force gender ('male', 'female', or null for random)
     * @param {boolean} options.fullEquipment - If true, equip all slots, otherwise random
     * @param {string} options.combatMode - 'peaceful' or 'violent'
     * @returns {Object} - Character configuration object
     */
    generateRandomCharacter(options = {}) {
        // Random gender if not specified
        const gender = options.gender || this.randomChoice(['male', 'female']);
        
        // Get equipment pool based on gender
        const equipmentPool = gender === 'male' ? this.maleEquipment : this.femaleEquipment;
        
        // Random skin
        const skin = this.randomChoice(this.skins);
        
        // Random hair
        const hairStyle = this.randomChoice(this.hairStyles);
        const hairColor = this.randomChoice(this.hairColors);
        
        // Random underwear
        const underwearStyle = this.randomChoice(this.underwearStyles);
        
        // Random equipment (with chance to not equip)
        const fullEquipment = options.fullEquipment !== undefined ? options.fullEquipment : Math.random() > 0.3;
        
        const bodyArmor = fullEquipment || Math.random() > 0.3 ? this.randomChoice(equipmentPool.bodyArmor) : 0;
        const helmet = fullEquipment || Math.random() > 0.5 ? this.randomChoice(equipmentPool.helmet) : 0;
        const mantle = fullEquipment || Math.random() > 0.6 ? this.randomChoice(equipmentPool.mantle) : 0;
        const legs = fullEquipment || Math.random() > 0.4 ? this.randomChoice(equipmentPool.legs) : 0;
        const boots = fullEquipment || Math.random() > 0.4 ? this.randomChoice(equipmentPool.boots) : 0;
        const shirt = fullEquipment || Math.random() > 0.5 ? this.randomChoice(equipmentPool.shirt) : 0;
        const weapon = fullEquipment || Math.random() > 0.4 ? this.randomChoice(equipmentPool.weapon) : 0;
        const shield = fullEquipment || Math.random() > 0.5 ? this.randomChoice(equipmentPool.shield) : 0;
        
        // Random combat mode
        const combatMode = options.combatMode || this.randomChoice(['peaceful', 'violent']);
        
        // Random colors for each equipment piece
        const helmetColor = helmet ? this.randomChoice(this.colorIndices) : 0;
        const bootsColor = boots ? this.randomChoice(this.colorIndices) : 0;
        const legsColor = legs ? this.randomChoice(this.colorIndices) : 0;
        const shirtColor = shirt ? this.randomChoice(this.colorIndices) : 0;
        const mantleColor = mantle ? this.randomChoice(this.colorIndices) : 0;
        const bodyArmorColor = bodyArmor ? this.randomChoice(this.colorIndices) : 0;
        const shieldColor = shield ? this.randomChoice(this.colorIndices) : 0;
        const weaponColor = weapon ? this.randomChoice(this.colorIndices) : 0;
        
        // Build appr values according to Game.cpp bit structure
        const appr1 = (hairStyle << 8) | (hairColor << 4) | underwearStyle;
        
        let appr2;
        if (combatMode === 'violent' && weapon > 0) {
            appr2 = 0x1000 | (weapon << 4);  // Set violent bit
        } else {
            appr2 = (weapon << 4);  // Peaceful mode
        }
        
        const appr3 = (bodyArmor << 12) | (legs << 8) | (helmet << 4) | shirt;
        const appr4 = (boots << 12) | (mantle << 8) | shield;  // Shield in bits 0-3
        
        // Build apprColor (all equipment colors)
        const apprColor = (weaponColor << 28) | (shieldColor << 24) | (bodyArmorColor << 20) | (mantleColor << 16) | 
                          (shirtColor << 12) | (legsColor << 8) | (bootsColor << 4) | helmetColor;
        
        return {
            gender,
            skin,
            hairStyle,
            hairColor,
            underwearStyle,
            combatMode,
            equipment: {
                bodyArmor,
                helmet,
                mantle,
                legs,
                boots,
                shirt,
                weapon,
                shield
            },
            colors: {
                helmet: helmetColor,
                boots: bootsColor,
                legs: legsColor,
                shirt: shirtColor,
                mantle: mantleColor,
                bodyArmor: bodyArmorColor,
                shield: shieldColor,
                weapon: weaponColor
            },
            appr1,
            appr2,
            appr3,
            appr4,
            apprColor
        };
    }
    
    /**
     * Create a Character instance from random configuration
     * @param {string} name - Character name
     * @param {Object} config - Configuration from generateRandomCharacter()
     * @returns {Character} - Character instance
     */
    createCharacterFromConfig(name, config) {
        const character = new Character(
            name,
            name,
            'npc',
            config.gender,
            config.skin
        );
        
        // Set appearance values
        character.appr1 = config.appr1;
        character.appr2 = config.appr2;
        character.appr3 = config.appr3;
        character.appr4 = config.appr4;
        character.apprColor = config.apprColor;
        
        // Set default stats
        character.level = Math.floor(Math.random() * 100) + 1;
        character.hp = 100;
        character.maxHp = 100;
        
        return character;
    }
    
    /**
     * Generate random position outside screen bounds
     * @param {number} canvasWidth - Canvas width
     * @param {number} canvasHeight - Canvas height
     * @param {number} margin - Margin outside visible area
     * @returns {Object} - {x, y} position
     */
    generateOffScreenPosition(canvasWidth, canvasHeight, margin = 100) {
        const side = Math.floor(Math.random() * 4); // 0=top, 1=right, 2=bottom, 3=left
        
        switch (side) {
            case 0: // Top
                return {
                    x: Math.random() * canvasWidth,
                    y: -margin
                };
            case 1: // Right
                return {
                    x: canvasWidth + margin,
                    y: Math.random() * canvasHeight
                };
            case 2: // Bottom
                return {
                    x: Math.random() * canvasWidth,
                    y: canvasHeight + margin
                };
            case 3: // Left
                return {
                    x: -margin,
                    y: Math.random() * canvasHeight
                };
        }
    }
    
    /**
     * Check if position is too close to any existing positions
     * @param {Object} pos - Position to check {x, y}
     * @param {Array} existingPositions - Array of existing positions
     * @param {number} minDistance - Minimum allowed distance
     * @returns {boolean} - True if position is valid
     */
    isPositionValid(pos, existingPositions, minDistance = 100) {
        for (const existing of existingPositions) {
            const dx = pos.x - existing.x;
            const dy = pos.y - existing.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < minDistance) {
                return false;
            }
        }
        return true;
    }
    
    /**
     * Generate valid off-screen position that's not too close to others
     * @param {number} canvasWidth - Canvas width
     * @param {number} canvasHeight - Canvas height
     * @param {Array} existingPositions - Array of existing positions
     * @param {number} maxAttempts - Maximum attempts to find valid position
     * @returns {Object|null} - {x, y} position or null if failed
     */
    generateValidOffScreenPosition(canvasWidth, canvasHeight, existingPositions, maxAttempts = 10) {
        for (let i = 0; i < maxAttempts; i++) {
            const pos = this.generateOffScreenPosition(canvasWidth, canvasHeight);
            if (this.isPositionValid(pos, existingPositions)) {
                return pos;
            }
        }
        return null; // Failed to find valid position
    }
    
    /**
     * Random choice from array
     * @param {Array} array - Array to choose from
     * @returns {*} - Random element
     */
    randomChoice(array) {
        return array[Math.floor(Math.random() * array.length)];
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CharacterRandomGenerator;
}

