/**
 * AMD Map File Loader for Node.js Server
 * Ported from Client/src/resources/AMDLoader.js
 */

const fs = require('fs');
const path = require('path');

class AMDLoader {
    constructor() {
        this.mapCache = new Map();
    }
    
    /**
     * Load an AMD map file
     * @param {string} filePath - Path to AMD file
     * @returns {Promise<AMDMap>}
     */
    async loadAMDFile(filePath) {
        // Check cache
        const cacheKey = filePath.toLowerCase();
        if (this.mapCache.has(cacheKey)) {
            return this.mapCache.get(cacheKey);
        }
        
        console.log(`[AMDLoader] Loading AMD map file: ${filePath}`);
        
        try {
            // Read file as buffer
            const buffer = await fs.promises.readFile(filePath);
            const amdMap = this.parseAMDFile(buffer, filePath);
            this.mapCache.set(cacheKey, amdMap);
            return amdMap;
        } catch (error) {
            console.error(`[AMDLoader] Failed to load AMD file: ${filePath} - ${error.message}`);
            throw error;
        }
    }
    
    /**
     * Parse AMD file from Buffer
     * @param {Buffer} buffer 
     * @param {string} filename 
     * @returns {AMDMap}
     */
    parseAMDFile(buffer, filename) {
        // Read header (first 256 bytes - text based)
        const headerBytes = buffer.slice(0, 256);
        const header = headerBytes.toString('ascii');
        const mapInfo = this.parseMapHeader(header);
        
        console.log(`[AMDLoader] Map: ${mapInfo.name}, Size: ${mapInfo.width}x${mapInfo.height}`);
        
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
                    tileSprite: buffer.readInt16LE(offset),
                    tileSpriteFrame: buffer.readInt16LE(offset + 2),
                    objectSprite: buffer.readInt16LE(offset + 4),
                    objectSpriteFrame: buffer.readInt16LE(offset + 6),
                    flags: buffer.readUInt8(offset + 8),
                    isMoveAllowed: (buffer.readUInt8(offset + 8) & 0x80) === 0,
                    isTeleport: (buffer.readUInt8(offset + 8) & 0x40) !== 0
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
        
        // The header can be all on one line or multiple lines
        // Split by both newlines and spaces to get all tokens
        const allTokens = cleanHeader.split(/[\r\n\s\t]+/).filter(t => t.length > 0);
        
        // Parse key=value pairs
        for (let i = 0; i < allTokens.length; i++) {
            const token = allTokens[i].toUpperCase();
            
            // Look for key followed by = and value
            if (token === 'MAPSIZEX' && i + 2 < allTokens.length && allTokens[i + 1] === '=') {
                info.width = parseInt(allTokens[i + 2]) || 0;
                i += 2;
            } else if (token === 'MAPSIZEY' && i + 2 < allTokens.length && allTokens[i + 1] === '=') {
                info.height = parseInt(allTokens[i + 2]) || 0;
                i += 2;
            } else if (token === 'TILESIZE' && i + 2 < allTokens.length && allTokens[i + 1] === '=') {
                info.tileSize = parseInt(allTokens[i + 2]) || 10;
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

module.exports = { AMDLoader, AMDMap };

