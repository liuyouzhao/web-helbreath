/**
 * MapData class for Helbreath Web Client
 * Ported from MapData.cpp
 */

class MapData {
    constructor(mapName) {
        this.mapName = mapName;
        this.width = 0;
        this.height = 0;
        this.tileWidth = 32;
        this.tileHeight = 32;
        this.tiles = [];
        this.staticObjectsList = [];
        
        // Map properties
        this.properties = {
            music: '',
            weather: 'none',
            teleportEnabled: true
        };
    }
    
    /**
     * Load map data from file
     * @param {string} url 
     */
    async loadFromFile(url) {
        HBUtils.log(`Loading map data: ${url}`);
        
        try {
            const response = await fetch(url);
            const text = await response.text();
            this.parseMapData(text);
            
            HBUtils.log(`Map loaded: ${this.mapName} (${this.width}x${this.height})`);
        } catch (error) {
            HBUtils.log(`Failed to load map: ${error.message}`, 'error');
            throw error;
        }
    }
    
    /**
     * Parse map data from text format
     * @param {string} data 
     */
    parseMapData(data) {
        const lines = data.split('\n').map(l => l.trim()).filter(l => l.length > 0);
        
        for (const line of lines) {
            if (line.startsWith('//') || line.startsWith('#')) continue;
            
            const tokens = HBUtils.parseToken(line);
            if (tokens.length === 0) continue;
            
            const command = tokens[0].toUpperCase();
            
            switch (command) {
                case 'MAPSIZE':
                    this.width = parseInt(tokens[1]);
                    this.height = parseInt(tokens[2]);
                    this.initializeTiles();
                    break;
                    
                case 'TILE':
                    this.addTile(parseInt(tokens[1]), parseInt(tokens[2]), parseInt(tokens[3]));
                    break;
                    
                case 'MUSIC':
                    this.properties.music = tokens[1];
                    break;
                    
                case 'WEATHER':
                    this.properties.weather = tokens[1];
                    break;
                    
                case 'OBJECT':
                    this.addObject(tokens);
                    break;
            }
        }
    }
    
    /**
     * Initialize tile array
     */
    initializeTiles() {
        this.tiles = [];
        this.staticObjectsList = [];
        for (let y = 0; y < this.height; y++) {
            const tileRow = [];
            for (let x = 0; x < this.width; x++) {
                tileRow.push(new Tile());
            }
            this.tiles.push(tileRow);
        }
    }
    
    /**
     * Add a tile at position
     * @param {number} x 
     * @param {number} y 
     * @param {number} tileIndex 
     */
    addTile(x, y, tileIndex) {
        if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
            this.tiles[y][x].tileIndex = tileIndex;
        }
    }
    
    /**
     * Get tile at position
     * @param {number} x 
     * @param {number} y 
     */
    getTile(x, y) {
        if (x >= 0 && x < this.width && y >= 0 && y < this.height) {
            return this.tiles[y][x];
        }
        return null;
    }
    
    /**
     * Add an object to the map
     * @param {Array} tokens 
     */
    addObject(tokens) {
        const object = {
            type: tokens[1],
            x: parseInt(tokens[2]),
            y: parseInt(tokens[3]),
            id: parseInt(tokens[4]) || 0
        };
        
        this.staticObjectsList.push(object);
    }
    
    /**
     * Check if position is walkable
     * @param {number} x 
     * @param {number} y 
     */
    isWalkable(x, y) {
        const tile = this.getTile(x, y);
        if (!tile) return false;
        
        // Check tile flags
        return (tile.flags & MapData.TILE_FLAG_BLOCKED) === 0;
    }
    
    /**
     * Get flat list of all static objects on the map.
     * @returns {Array<Object>}
     */
    getAllStaticObjects() {
        return this.staticObjectsList;
    }

    /**
     * Set tile size (world units per tile).
     * @param {number} width 
     * @param {number} height 
     */
    setTileSize(width, height) {
        if (typeof width === 'number' && width > 0) {
            this.tileWidth = width;
        }
        if (typeof height === 'number' && height > 0) {
            this.tileHeight = height;
        }
    }

    /**
     * Compute visible tile range based on camera and view dimensions.
     * @param {number} cameraX 
     * @param {number} cameraY 
     * @param {number} viewWidth 
     * @param {number} viewHeight 
     * @returns {{startX:number,startY:number,endX:number,endY:number}}
     */
    getVisibleTileRange(cameraX, cameraY, viewWidth, viewHeight) {
        const tileWidth = this.tileWidth || 1;
        const tileHeight = this.tileHeight || 1;
        const startX = Math.max(0, Math.floor(cameraX / tileWidth));
        const startY = Math.max(0, Math.floor(cameraY / tileHeight));
        const endX = Math.min(this.width, startX + Math.ceil(viewWidth / tileWidth) + 1);
        const endY = Math.min(this.height, startY + Math.ceil(viewHeight / tileHeight) + 1);
        return { startX, startY, endX, endY };
    }

    /**
     * Check if tile coordinate is inside map bounds.
     * @param {number} tileX 
     * @param {number} tileY 
     * @returns {boolean}
     */
    isInsideMap(tileX, tileY) {
        return (
            tileX >= 0 && tileX < this.width &&
            tileY >= 0 && tileY < this.height
        );
    }
}

// Tile flags
MapData.TILE_FLAG_BLOCKED = 0x01;
MapData.TILE_FLAG_WATER = 0x02;
MapData.TILE_FLAG_TELEPORT = 0x04;

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = MapData;
}

