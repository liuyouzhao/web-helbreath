/**
 * Map Info TXT File Loader for Node.js Server
 * Parses map configuration files (.txt) that contain teleport locations, waypoints, etc.
 */

const fs = require('fs');
const path = require('path');

class MapInfoLoader {
    constructor() {
        this.mapInfoCache = new Map();
    }
    
    /**
     * Load a map info TXT file
     * @param {string} filePath - Path to TXT file
     * @returns {Promise<MapInfo>}
     */
    async loadMapInfo(filePath) {
        // Check cache
        const cacheKey = filePath.toLowerCase();
        if (this.mapInfoCache.has(cacheKey)) {
            return this.mapInfoCache.get(cacheKey);
        }
        
        console.log(`[MapInfoLoader] Loading map info file: ${filePath}`);
        
        try {
            const content = await fs.promises.readFile(filePath, 'utf-8');
            const mapInfo = this.parseMapInfo(content, filePath);
            this.mapInfoCache.set(cacheKey, mapInfo);
            return mapInfo;
        } catch (error) {
            console.error(`[MapInfoLoader] Failed to load map info file: ${filePath} - ${error.message}`);
            throw error;
        }
    }
    
    /**
     * Parse map info from text content
     * @param {string} content 
     * @param {string} filename 
     * @returns {MapInfo}
     */
    parseMapInfo(content, filename) {
        const lines = content.split(/\r?\n/);
        const info = {
            mapLocation: '',
            initialPoint: null,
            pkMode: 0,
            type: 0,
            dropType: 0,
            limitedCast: 0,
            teleports: [],
            waypoints: [],
            npcs: [],
            fixedDayOrNightMode: 0,
            maximumObject: 0,
            mobGenerators: []
        };
        
        let inMapInfo = false;
        
        for (const line of lines) {
            const trimmed = line.trim();
            
            // Skip comments and empty lines
            if (!trimmed || trimmed.startsWith('//')) {
                continue;
            }
            
            // Check for [MAP-INFO] section
            if (trimmed === '[MAP-INFO]') {
                inMapInfo = true;
                continue;
            }
            
            if (trimmed === '[END-MAP-INFO]') {
                break;
            }
            
            if (!inMapInfo) {
                continue;
            }
            
            // Parse key-value pairs
            const parts = trimmed.split(/\s*=\s*/);
            if (parts.length < 2) {
                continue;
            }
            
            const key = parts[0].trim().toLowerCase();
            const value = parts.slice(1).join('=').trim();
            
            switch (key) {
                case 'map-location':
                    info.mapLocation = value;
                    break;
                    
                case 'initial-point':
                    // Format: "1  40 52" (pointId x y)
                    const initParts = value.split(/\s+/);
                    if (initParts.length >= 3) {
                        info.initialPoint = {
                            pointId: parseInt(initParts[0]) || 1,
                            x: parseInt(initParts[1]) || 0,
                            y: parseInt(initParts[2]) || 0
                        };
                    }
                    break;
                    
                case 'pk-mode':
                    info.pkMode = parseInt(value) || 0;
                    break;
                    
                case 'type':
                    info.type = parseInt(value) || 0;
                    break;
                    
                case 'drop-type':
                    info.dropType = parseInt(value) || 0;
                    break;
                    
                case 'limited-cast':
                    info.limitedCast = parseInt(value) || 0;
                    break;
                    
                case 'teleport-loc':
                    // Format: "38     49     aresden             97    161    4"
                    // SX SY DestMapName DX DY Dir
                    const teleportParts = value.split(/\s+/).filter(p => p.length > 0);
                    if (teleportParts.length >= 6) {
                        info.teleports.push({
                            sourceX: parseInt(teleportParts[0]) || 0,
                            sourceY: parseInt(teleportParts[1]) || 0,
                            destMapName: teleportParts[2],
                            destX: parseInt(teleportParts[3]) || 0,
                            destY: parseInt(teleportParts[4]) || 0,
                            direction: parseInt(teleportParts[5]) || 0
                        });
                    }
                    break;
                    
                case 'waypoint':
                    // Format: "1      57     50"
                    // Num X Y
                    const waypointParts = value.split(/\s+/).filter(p => p.length > 0);
                    if (waypointParts.length >= 3) {
                        info.waypoints.push({
                            number: parseInt(waypointParts[0]) || 0,
                            x: parseInt(waypointParts[1]) || 0,
                            y: parseInt(waypointParts[2]) || 0
                        });
                    }
                    break;
                    
                case 'npc':
                    // Format: "Gail            1           1 2 3 4 5 6 7 8 9 10         1"
                    // Name MoveType WaypointIndexes NamePrefix
                    const npcParts = value.split(/\s+/).filter(p => p.length > 0);
                    if (npcParts.length >= 3) {
                        const waypointIndexes = npcParts.slice(2, -1).map(w => parseInt(w) || 0);
                        info.npcs.push({
                            name: npcParts[0],
                            moveType: parseInt(npcParts[1]) || 0,
                            waypointIndexes: waypointIndexes,
                            namePrefix: parseInt(npcParts[npcParts.length - 1]) || 0
                        });
                    }
                    break;
                    
                case 'fixed-dayornight-mode':
                    info.fixedDayOrNightMode = parseInt(value) || 0;
                    break;
                    
                case 'maximum-object':
                    info.maximumObject = parseInt(value) || 0;
                    break;
                    
                case 'spot-mob-generator':
                    // Format: "1   1    35 32 90 90            34  60"
                    // Num Type X1 Y1 X2 Y2 Mob MobNum
                    const mobParts = value.split(/\s+/).filter(p => p.length > 0);
                    if (mobParts.length >= 8) {
                        info.mobGenerators.push({
                            number: parseInt(mobParts[0]) || 0,
                            type: parseInt(mobParts[1]) || 0,
                            area: {
                                x1: parseInt(mobParts[2]) || 0,
                                y1: parseInt(mobParts[3]) || 0,
                                x2: parseInt(mobParts[4]) || 0,
                                y2: parseInt(mobParts[5]) || 0
                            },
                            mobId: parseInt(mobParts[6]) || 0,
                            mobCount: parseInt(mobParts[7]) || 0
                        });
                    }
                    break;
            }
        }
        
        return new MapInfo(filename, info);
    }
}

/**
 * Represents map info data
 */
class MapInfo {
    constructor(filename, info) {
        this.filename = filename;
        this.mapLocation = info.mapLocation;
        this.initialPoint = info.initialPoint;
        this.pkMode = info.pkMode;
        this.type = info.type;
        this.dropType = info.dropType;
        this.limitedCast = info.limitedCast;
        this.teleports = info.teleports;
        this.waypoints = info.waypoints;
        this.npcs = info.npcs;
        this.fixedDayOrNightMode = info.fixedDayOrNightMode;
        this.maximumObject = info.maximumObject;
        this.mobGenerators = info.mobGenerators;
    }
    
    /**
     * Get teleport at position
     * @param {number} x 
     * @param {number} y 
     * @returns {Object|null}
     */
    getTeleportAt(x, y) {
        return this.teleports.find(tp => tp.sourceX === x && tp.sourceY === y) || null;
    }
    
    /**
     * Get waypoint by number
     * @param {number} number 
     * @returns {Object|null}
     */
    getWaypoint(number) {
        return this.waypoints.find(wp => wp.number === number) || null;
    }
}

module.exports = { MapInfoLoader, MapInfo };

