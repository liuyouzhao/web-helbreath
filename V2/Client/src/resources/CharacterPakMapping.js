/**
 * Character PAK File Mapping for Helbreath Web Client
 * Contains ONLY character body and hair sprites
 * 
 * Source: Sources/Client/SpriteID.h and Game.cpp
 * Bodies: Game.cpp line 8582
 * Hair: Game.cpp lines 3438-3449 (male), 3615-3626 (female)
 */

class CharacterPakMapping {
    constructor() {
        // ================================================================
        // CHARACTER BODY SPRITES
        // ================================================================
        // From Sources/Client/Game.cpp lines 3257-3270:
        // MakeSprite("Bm", 500 + 15*8*0, 96, TRUE); - 96 sprites per PAK
        // MakeSprite("Wm", 500 + 15*8*1, 96, TRUE); - 96 sprites per PAK
        // ...etc
        // Sprite ID formula: baseId + (pose * 8) + direction
        // But PAK only contains 96 images (not all 15 poses × 8 directions = 120)
        // PAK contains: 12 poses × 8 directions = 96 images
        this.bodyMapping = [
            { pakName: 'Bm.pak', startId: 500, count: 96, type: 'body', 
              gender: 'male', skin: 'black', poses: 12, directions: 8 },
            { pakName: 'Wm.pak', startId: 620, count: 96, type: 'body',
              gender: 'male', skin: 'white', poses: 12, directions: 8 },
            { pakName: 'Ym.pak', startId: 740, count: 96, type: 'body',
              gender: 'male', skin: 'yellow', poses: 12, directions: 8 },
            { pakName: 'Bw.pak', startId: 860, count: 96, type: 'body',
              gender: 'female', skin: 'black', poses: 12, directions: 8 },
            { pakName: 'Ww.pak', startId: 980, count: 96, type: 'body',
              gender: 'female', skin: 'white', poses: 12, directions: 8 },
            { pakName: 'Yw.pak', startId: 1100, count: 96, type: 'body',
              gender: 'female', skin: 'yellow', poses: 12, directions: 8 }
        ];
        
        // ================================================================
        // HAIR SPRITES
        // ================================================================
        // From testing: PAK contains 96 images = 8 hair styles × 12 poses
        // NOT 12 styles × 8 poses (that was a wrong assumption!)
        // 
        // Each sprite = ONE image = ONE hair style at ONE pose
        // Need to determine correct PAK index formula through testing
        this.hairMapping = [
            { pakName: 'Mhr.pak', startId: 1600, count: 96, type: 'hair',
              gender: 'male', styles: 8, poses: 12 },
            { pakName: 'Whr.pak', startId: 11600, count: 96, type: 'hair',
              gender: 'female', styles: 8, poses: 12 }
        ];
        
        // Combined mapping for iteration
        this.mapping = [...this.bodyMapping, ...this.hairMapping];
    }
    
    /**
     * Get PAK info for a body sprite ID
     * @param {number} spriteId - Game sprite ID
     * @returns {Object|null} - { pakName, startId, endId, pakIndex, gender, skin, ... }
     */
    getBodyPakInfo(spriteId) {
        for (const map of this.bodyMapping) {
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
     * Get PAK info for a hair sprite ID
     * @param {number} spriteId - Game sprite ID
     * @returns {Object|null} - { pakName, startId, endId, pakIndex, gender, ... }
     */
    getHairPakInfo(spriteId) {
        for (const map of this.hairMapping) {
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
     * Get all body PAK names
     * @returns {string[]}
     */
    getBodyPakNames() {
        return this.bodyMapping.map(m => m.pakName);
    }
    
    /**
     * Get all hair PAK names
     * @returns {string[]}
     */
    getHairPakNames() {
        return this.hairMapping.map(m => m.pakName);
    }
    
    /**
     * Get all character PAK names (bodies + hair)
     * @returns {string[]}
     */
    getAllPakNames() {
        return [...this.getBodyPakNames(), ...this.getHairPakNames()];
    }
    
    /**
     * Get body mapping by gender and skin
     * @param {string} gender - "male" or "female"
     * @param {string} skin - "black", "white", or "yellow"
     * @returns {Object|null} - Full mapping object with metadata
     */
    getBodyMapping(gender, skin) {
        return this.bodyMapping.find(m => m.gender === gender && m.skin === skin) || null;
    }
    
    /**
     * Get hair mapping by gender
     * @param {string} gender - "male" or "female"
     * @returns {Object|null} - Full mapping object with metadata
     */
    getHairMapping(gender) {
        return this.hairMapping.find(m => m.gender === gender) || null;
    }
    
    /**
     * Get all mappings of a specific type
     * @param {string} type - Type to filter by ("body" or "hair")
     * @returns {Array} - Array of mapping objects
     */
    getMappingsByType(type) {
        return this.mapping.filter(m => m.type === type);
    }
    
    /**
     * Get info for any character sprite ID (tries body and hair)
     * @param {number} spriteId 
     * @returns {Object|null}
     */
    getAnyPakInfo(spriteId) {
        return this.getBodyPakInfo(spriteId) || this.getHairPakInfo(spriteId);
    }
}

// Create singleton instance
const CHARACTER_PAK_MAPPING = new CharacterPakMapping();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CharacterPakMapping, CHARACTER_PAK_MAPPING };
}

