/**
 * Complete Sprite ID to PAK file mapping
 * Extracted from Sources/Client/Game.cpp - MakeTileSpr() calls
 * 
 * Format: MakeTileSpr("pakname", startID, count, alphaEffect)
 * - PAK index 0 maps to game sprite ID = startID
 * - PAK index N maps to game sprite ID = startID + N
 */

class SpriteMapping {
    constructor() {
        // Complete mapping from C++ Game.cpp lines 3097-3155
        // NOTE: 'both' type means can be used as both tile and object sprites!
        this.mapping = [
            // Ground tiles
            { pakName: 'maptiles1.pak', startId: 0, count: 32, type: 'both' },
            
            // Structures and interiors
            { pakName: 'Structures1.pak', startId: 50, count: 20, type: 'both' },
            { pakName: 'Sinside1.pak', startId: 70, count: 27, type: 'both' },
            
            // Trees and shadows
            { pakName: 'Trees1.pak', startId: 100, count: 46, type: 'object' },
            { pakName: 'TreeShadows.pak', startId: 150, count: 46, type: 'object' },
            
            // Objects (buildings, decorations)
            { pakName: 'Objects1.pak', startId: 200, count: 10, type: 'object' },
            { pakName: 'Objects2.pak', startId: 211, count: 5, type: 'object' },
            { pakName: 'Objects3.pak', startId: 216, count: 4, type: 'object' },
            { pakName: 'Objects4.pak', startId: 220, count: 2, type: 'object' },
            
            // Special tiles
            { pakName: 'Tile223-225.pak', startId: 223, count: 3, type: 'object' },
            { pakName: 'Tile226-229.pak', startId: 226, count: 4, type: 'object' },
            
            // More objects
            { pakName: 'Objects5.pak', startId: 230, count: 9, type: 'object' },
            { pakName: 'Objects6.pak', startId: 238, count: 4, type: 'object' },
            { pakName: 'Objects7.pak', startId: 242, count: 7, type: 'object' },
            
            // Extended map tiles
            { pakName: 'maptiles2.pak', startId: 300, count: 15, type: 'tile' },
            { pakName: 'maptiles3.pak', startId: 315, count: 5, type: 'tile' },
            { pakName: 'maptiles4.pak', startId: 320, count: 10, type: 'tile' },
            { pakName: 'maptiles5.pak', startId: 330, count: 19, type: 'tile' },
            { pakName: 'maptiles6.pak', startId: 349, count: 4, type: 'tile' },
            
            // Extended tile sets (can be used as BOTH tiles and objects!)
            { pakName: 'maptiles353-361.pak', startId: 353, count: 9, type: 'both' },
            { pakName: 'Tile363-366.pak', startId: 363, count: 4, type: 'both' },
            { pakName: 'Tile367-367.pak', startId: 367, count: 1, type: 'both' }, // Fountains
            { pakName: 'Tile370-381.pak', startId: 370, count: 12, type: 'both' },
            { pakName: 'Tile382-387.pak', startId: 382, count: 6, type: 'both' },
            { pakName: 'Tile388-402.pak', startId: 388, count: 15, type: 'both' }, // Roads!
            { pakName: 'Tile403-405.pak', startId: 403, count: 3, type: 'both' },
            { pakName: 'Tile406-421.pak', startId: 406, count: 16, type: 'both' },
            { pakName: 'Tile422-429.pak', startId: 422, count: 8, type: 'both' },
            { pakName: 'Tile430-443.pak', startId: 430, count: 14, type: 'both' },
            { pakName: 'Tile444-444.pak', startId: 444, count: 1, type: 'both' },
            { pakName: 'Tile445-461.pak', startId: 445, count: 17, type: 'both' },
            { pakName: 'Tile462-473.pak', startId: 462, count: 12, type: 'both' },
            { pakName: 'Tile474-478.pak', startId: 474, count: 5, type: 'both' },
            { pakName: 'Tile479-488.pak', startId: 479, count: 10, type: 'both' },
            { pakName: 'Tile489-522.pak', startId: 489, count: 34, type: 'both' }, // Drunken City
            { pakName: 'Tile523-530.pak', startId: 523, count: 8, type: 'both' },  // Rampart
            { pakName: 'Tile531-540.pak', startId: 531, count: 10, type: 'both' }, // GodH + Bridge
            { pakName: 'Tile541-545.pak', startId: 541, count: 5, type: 'both' }   // GodH
        ];
        
        // Character sprite mappings (from Game.cpp lines 3257-3270)
        // Character sprites: 500 + 15*8*typeOffset, 96 frames each
        // Formula: baseId = 500 + (120 * characterType)
        this.characterMapping = [
            { pakName: 'Bm.pak', startId: 500, count: 96, type: 'character' },   // Black Male
            { pakName: 'Wm.pak', startId: 620, count: 96, type: 'character' },   // White Male
            { pakName: 'Ym.pak', startId: 740, count: 96, type: 'character' },   // Yellow Male
            { pakName: 'Bw.pak', startId: 860, count: 96, type: 'character' },   // Black Female
            { pakName: 'Ww.pak', startId: 980, count: 96, type: 'character' },   // White Female
            { pakName: 'Yw.pak', startId: 1100, count: 96, type: 'character' }   // Yellow Female
        ];
        
        // Merge character mappings into main mapping
        this.mapping = this.mapping.concat(this.characterMapping);
        
        // Build lookup tables for fast access
        this.tilePaks = new Map();
        this.objectPaks = new Map();
        
        for (const map of this.mapping) {
            const endId = map.startId + map.count - 1;
            const entry = { ...map, endId };
            
            if (map.type === 'tile') {
                this.tilePaks.set(map.pakName, entry);
            } else {
                this.objectPaks.set(map.pakName, entry);
            }
        }
    }
    
    /**
     * Get PAK info for a tile sprite ID
     * @param {number} spriteId - Game sprite ID
     * @returns {Object|null} - { pakName, startId, endId, pakIndex }
     */
    getTilePakInfo(spriteId) {
        for (const map of this.mapping) {
            // Check both 'tile' and 'both' types
            if (map.type === 'tile' || map.type === 'both') {
                const endId = map.startId + map.count - 1;
                if (spriteId >= map.startId && spriteId <= endId) {
                    return {
                        pakName: map.pakName,
                        startId: map.startId,
                        endId: endId,
                        pakIndex: spriteId - map.startId
                    };
                }
            }
        }
        return null;
    }
    
    /**
     * Get PAK info for an object sprite ID
     * @param {number} spriteId - Game sprite ID
     * @returns {Object|null} - { pakName, startId, endId, pakIndex }
     */
    getObjectPakInfo(spriteId) {
        for (const map of this.mapping) {
            // Check both 'object' and 'both' types
            if (map.type === 'object' || map.type === 'both') {
                const endId = map.startId + map.count - 1;
                if (spriteId >= map.startId && spriteId <= endId) {
                    return {
                        pakName: map.pakName,
                        startId: map.startId,
                        endId: endId,
                        pakIndex: spriteId - map.startId
                    };
                }
            }
        }
        return null;
    }
    
    /**
     * Get all tile PAK names
     * @returns {string[]}
     */
    getTilePakNames() {
        return this.mapping
            .filter(m => m.type === 'tile' || m.type === 'both')
            .map(m => m.pakName);
    }
    
    /**
     * Get all object PAK names
     * @returns {string[]}
     */
    getObjectPakNames() {
        return this.mapping
            .filter(m => m.type === 'object' || m.type === 'both')
            .map(m => m.pakName);
    }
    
    /**
     * Get PAK info for a character sprite ID
     * @param {number} spriteId - Game sprite ID
     * @returns {Object|null} - { pakName, startId, endId, pakIndex }
     */
    getCharacterPakInfo(spriteId) {
        for (const map of this.mapping) {
            if (map.type === 'character') {
                const endId = map.startId + map.count - 1;
                if (spriteId >= map.startId && spriteId <= endId) {
                    return {
                        pakName: map.pakName,
                        startId: map.startId,
                        endId: endId,
                        pakIndex: spriteId - map.startId
                    };
                }
            }
        }
        return null;
    }
    
    /**
     * Get all character PAK names
     * @returns {string[]}
     */
    getCharacterPakNames() {
        return this.mapping
            .filter(m => m.type === 'character')
            .map(m => m.pakName);
    }
    
    /**
     * Get info for any sprite ID (tries tile, object, and character)
     * @param {number} spriteId 
     * @returns {Object|null}
     */
    getAnyPakInfo(spriteId) {
        return this.getTilePakInfo(spriteId) || 
               this.getObjectPakInfo(spriteId) || 
               this.getCharacterPakInfo(spriteId);
    }
}

// Create singleton instance
const SPRITE_MAPPING = new SpriteMapping();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SpriteMapping, SPRITE_MAPPING };
}

