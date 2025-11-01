/**
 * MapData class for Helbreath Web Client
 * Ported from MapData.cpp
 */

class MapData {
    constructor(mapName) {
        this.mapName = mapName;
        this.width = 0;
        this.height = 0;
        this.tiles = [];
        this.dynamicObjects = [];
        this.staticObjects = [];
        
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
        for (let y = 0; y < this.height; y++) {
            const row = [];
            for (let x = 0; x < this.width; x++) {
                row.push(new Tile());
            }
            this.tiles.push(row);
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
        
        this.staticObjects.push(object);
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
     * Draw visible portion of map
     * @param {Renderer} renderer 
     * @param {number} cameraX 
     * @param {number} cameraY 
     * @param {number} viewWidth 
     * @param {number} viewHeight 
     */
    draw(renderer, cameraX, cameraY, viewWidth, viewHeight) {
        const tileSize = 32; // Standard tile size
        
        // Calculate visible tile range
        const startX = Math.floor(cameraX / tileSize);
        const startY = Math.floor(cameraY / tileSize);
        const endX = Math.min(startX + Math.ceil(viewWidth / tileSize) + 1, this.width);
        const endY = Math.min(startY + Math.ceil(viewHeight / tileSize) + 1, this.height);
        
        // Draw tiles
        for (let y = Math.max(0, startY); y < endY; y++) {
            for (let x = Math.max(0, startX); x < endX; x++) {
                const tile = this.tiles[y][x];
                if (tile && tile.sprite) {
                    tile.draw(renderer, x * tileSize, y * tileSize);
                }
            }
        }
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

