/**
 * AMD Map File Loader for Helbreath Web Client
 * Ported from MapData.cpp - OpenMapDataFile()
 */

class AMDLoader {
    constructor() {
        this.mapCache = new Map();
    }
    
    /**
     * Load an AMD map file (case-insensitive via HBUtils.loadFile)
     * @param {string} url - URL to AMD file
     * @returns {Promise<AMDMap>}
     */
    async loadAMDFile(url) {
        // Check cache (normalize to lowercase for cache key)
        const cacheKey = url.toLowerCase();
        if (this.mapCache.has(cacheKey)) {
            return this.mapCache.get(cacheKey);
        }
        
        HBUtils.log(`Loading AMD map file: ${url}`);
        
        try {
            // HBUtils.loadFile automatically handles case-insensitivity
            const arrayBuffer = await HBUtils.loadFile(url);
            const amdMap = this.parseAMDFile(arrayBuffer, url);
            this.mapCache.set(cacheKey, amdMap);
            return amdMap;
        } catch (error) {
            HBUtils.log(`Failed to load AMD file: ${url} - ${error.message}`, 'error');
            throw error;
        }
    }
    
    /**
     * Parse AMD file from ArrayBuffer
     * @param {ArrayBuffer} arrayBuffer 
     * @param {string} filename 
     * @returns {AMDMap}
     */
    parseAMDFile(arrayBuffer, filename) {
        const view = new DataView(arrayBuffer);
        
        // Read header (first 256 bytes - text based)
        const headerBytes = new Uint8Array(arrayBuffer, 0, 256);
        const header = new TextDecoder('ascii').decode(headerBytes);
        const mapInfo = this.parseMapHeader(header);
        
        HBUtils.log(`Map: ${mapInfo.name}, Size: ${mapInfo.width}x${mapInfo.height}`);
        
        // Read tile data (10 bytes per tile)
        // IMPORTANT: C++ uses m_tile[x][y] indexing (X first, Y second)
        // File format: tile[0,0], tile[1,0], ... tile[width-1,0], tile[0,1], tile[1,1], ...
        const tileDataOffset = 256;
        const tiles = [];
        
        // Initialize columns (X is first index in C++)
        for (let x = 0; x < mapInfo.width; x++) {
            tiles[x] = [];
        }
        
        // Read in Y-major order (as file is stored), but index as [x][y]
        for (let y = 0; y < mapInfo.height; y++) {
            for (let x = 0; x < mapInfo.width; x++) {
                const offset = tileDataOffset + (y * mapInfo.width + x) * 10;
                
                const tile = {
                    tileSprite: HBUtils.readInt16LE(view, offset),
                    tileSpriteFrame: HBUtils.readInt16LE(view, offset + 2),
                    objectSprite: HBUtils.readInt16LE(view, offset + 4),
                    objectSpriteFrame: HBUtils.readInt16LE(view, offset + 6),
                    flags: view.getUint8(offset + 8),
                    isMoveAllowed: (view.getUint8(offset + 8) & 0x80) === 0,
                    isTeleport: (view.getUint8(offset + 8) & 0x40) !== 0
                };
                
                // Store as [x][y] to match C++ m_tile[x][y] indexing
                tiles[x][y] = tile;
            }
        }
        
        return new AMDMap(filename, mapInfo, tiles);
    }
    
    /**
     * Parse map header (256 bytes text data)
     * Format: "MAPSIZEX = 300 MAPSIZEY = 300 TILESIZE = 10"
     * @param {string} header 
     * @returns {Object}
     */
    parseMapHeader(header) {
        const info = {
            name: '',
            width: 0,
            height: 0,
            music: '',
            rect: { x: 0, y: 0 },
            tileSize: 10
        };
        
        // Clean header - remove null bytes
        const cleanHeader = header.replace(/\0/g, '').trim();
        
        console.log('Raw header:', cleanHeader);
        
        // The header can be all on one line or multiple lines
        // Split by both newlines and spaces to get all tokens
        const allTokens = cleanHeader.split(/[\r\n\s\t]+/).filter(t => t.length > 0);
        
        console.log('Header tokens:', allTokens);
        
        // Parse key=value pairs
        for (let i = 0; i < allTokens.length; i++) {
            const token = allTokens[i].toUpperCase();
            
            // Look for key followed by = and value
            if (token === 'MAPSIZEX' && i + 2 < allTokens.length && allTokens[i + 1] === '=') {
                info.width = parseInt(allTokens[i + 2]) || 0;
                console.log(`Found MAPSIZEX: ${info.width}`);
                i += 2;
            } else if (token === 'MAPSIZEY' && i + 2 < allTokens.length && allTokens[i + 1] === '=') {
                info.height = parseInt(allTokens[i + 2]) || 0;
                console.log(`Found MAPSIZEY: ${info.height}`);
                i += 2;
            } else if (token === 'TILESIZE' && i + 2 < allTokens.length && allTokens[i + 1] === '=') {
                info.tileSize = parseInt(allTokens[i + 2]) || 10;
                console.log(`Found TILESIZE: ${info.tileSize}`);
                i += 2;
            } else if (token === 'MAPNAME' && i + 2 < allTokens.length && allTokens[i + 1] === '=') {
                info.name = allTokens[i + 2];
                i += 2;
            } else if (token === 'MUSIC' && i + 2 < allTokens.length && allTokens[i + 1] === '=') {
                info.music = allTokens[i + 2];
                i += 2;
            } else if (token === 'RECT' && i + 3 < allTokens.length && allTokens[i + 1] === '=') {
                info.rect.x = parseInt(allTokens[i + 2]) || 0;
                info.rect.y = parseInt(allTokens[i + 3]) || 0;
                i += 3;
            }
        }
        
        console.log('Parsed map info:', info);
        
        return info;
    }
}

/**
 * Represents an AMD map
 */
class AMDMap {
    constructor(filename, mapInfo, tiles) {
        this.filename = filename;
        this.name = mapInfo.name;
        this.width = mapInfo.width;
        this.height = mapInfo.height;
        this.music = mapInfo.music;
        this.rect = mapInfo.rect;
        this.tiles = tiles;
    }
    
    /**
     * Get tile at position
     * @param {number} x 
     * @param {number} y 
     */
    getTile(x, y) {
        if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
            return this.tiles[x][y];  // Match C++ m_tile[x][y] indexing
        }
        return null;
    }
    
    /**
     * Check if position is walkable
     * @param {number} x 
     * @param {number} y 
     */
    isWalkable(x, y) {
        const tile = this.getTile(x, y);
        return tile ? tile.isMoveAllowed : false;
    }
    
    /**
     * Check if position is teleport
     * @param {number} x 
     * @param {number} y 
     */
    isTeleport(x, y) {
        const tile = this.getTile(x, y);
        return tile ? tile.isTeleport : false;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { AMDLoader, AMDMap };
}

