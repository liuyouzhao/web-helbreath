/**
 * Character class for game server
 * Represents a game character (player or NPC)
 */
class Character {
    constructor(characterId, characterData) {
        this.characterId = characterId;
        this.characterData = characterData; // From database
        
        // Owner (Player instance)
        this.owner = null;
        
        // Grid position (in grid coordinates, not pixels)
        this.gridX = Math.floor(characterData.x / 32);
        this.gridY = Math.floor(characterData.y / 32);
        
        // Pixel position (for smooth movement)
        this.pixelX = characterData.x;
        this.pixelY = characterData.y;
        
        // Direction (0-7, 8 directions)
        this.direction = characterData.direction || 4;
        
        // Mode/pose
        this.mode = characterData.mode || 'idle';
        this.pose = this._modeToPose(this.mode);
        
        // Speed (grids per second)
        this.speed = 0; // 0 = stopped, 1 = walking, 2 = running
        
        // Peaceful state (determines if character is in peaceful or combat mode)
        this.isPeaceful = true; // Default to peaceful
        
        // Stats
        this.level = characterData.level || 1;
        this.hp = characterData.hp || 100;
        this.maxHp = characterData.maxHp || 100;
        this.mp = characterData.mp || 50;
        this.maxMp = characterData.maxMp || 50;
        this.sp = characterData.sp || 50;
        this.maxSp = characterData.maxSp || 50;
        
        // Attributes
        this.str = characterData.str || 10;
        this.int = characterData.int || 10;
        this.vit = characterData.vit || 10;
        this.dex = characterData.dex || 10;
        this.mag = characterData.mag || 10;
        this.chr = characterData.chr || 10;
        this.luck = characterData.luck || 10;
        
        // Appearance
        this.gender = characterData.gender || 'male';
        this.skin = characterData.skin || 'white';
        this.appr1 = characterData.appr1 || 0;
        this.appr2 = characterData.appr2 || 0;
        this.appr3 = characterData.appr3 || 0;
        this.appr4 = characterData.appr4 || 0;
        this.apprColor = characterData.apprColor || 0;
        
        // Map
        this.mapName = characterData.mapName || 'ARESDEN';
        
        // Timestamps
        this.createdAt = Date.now();
        this.lastUpdate = Date.now();
    }
    
    /**
     * Set owner (Player instance)
     * @param {Player} owner - Player instance or null
     */
    setOwner(owner) {
        this.owner = owner;
    }
    
    /**
     * Convert mode string to pose number
     * @param {string} mode - Mode string
     * @returns {number} Pose number
     */
    _modeToPose(mode) {
        const modeMap = {
            'idle': 0,
            'walking': 2,
            'running': 3,
            'attacking': 4,
            'casting': 5,
            'dying': 6,
            'dead': 7
        };
        return modeMap[mode] || 0;
    }
    
    /**
     * Convert pose number to mode string
     * @param {number} pose - Pose number
     * @returns {string} Mode string
     */
    _poseToMode(pose) {
        const poseMap = {
            0: 'idle',
            2: 'walking',
            3: 'running',
            4: 'attacking',
            5: 'casting',
            6: 'dying',
            7: 'dead'
        };
        return poseMap[pose] || 'idle';
    }
    
    /**
     * Set mode
     * @param {string} mode - Mode string
     */
    setMode(mode) {
        this.mode = mode;
        this.pose = this._modeToPose(mode);
        this.lastUpdate = Date.now();
    }
    
    /**
     * Set pose
     * @param {number} pose - Pose number
     */
    setPose(pose) {
        this.pose = pose;
        this.mode = this._poseToMode(pose);
        this.lastUpdate = Date.now();
    }
    
    /**
     * Set grid position
     * @param {number} gridX - Grid X
     * @param {number} gridY - Grid Y
     */
    setGridPosition(gridX, gridY) {
        this.gridX = gridX;
        this.gridY = gridY;
        this.pixelX = gridX * 32;
        this.pixelY = gridY * 32;
        this.lastUpdate = Date.now();
    }
    
    /**
     * Set pixel position
     * @param {number} pixelX - Pixel X
     * @param {number} pixelY - Pixel Y
     */
    setPixelPosition(pixelX, pixelY) {
        this.pixelX = pixelX;
        this.pixelY = pixelY;
        this.gridX = Math.floor(pixelX / 32);
        this.gridY = Math.floor(pixelY / 32);
        this.lastUpdate = Date.now();
    }
    
    /**
     * Set direction
     * @param {number} direction - Direction (0-7)
     */
    setDirection(direction) {
        this.direction = Math.max(0, Math.min(7, direction));
        this.lastUpdate = Date.now();
    }
    
    /**
     * Set speed
     * @param {number} speed - Speed (0 = stopped, 1 = walking, 2 = running)
     */
    setSpeed(speed) {
        this.speed = Math.max(0, Math.min(2, speed));
        this.lastUpdate = Date.now();
    }
    
    /**
     * Set peaceful state
     * @param {boolean} isPeaceful - Whether character is peaceful
     */
    setPeaceful(isPeaceful) {
        this.isPeaceful = isPeaceful;
        this.lastUpdate = Date.now();
    }
    
    /**
     * Get pose based on peaceful state
     * @returns {number} Pose number
     */
    getPose() {
        // If peaceful, use peaceful poses (0, 2, 3)
        // If not peaceful, use combat poses (100, 102, 103, 104)
        const basePose = this.pose;
        if (this.isPeaceful) {
            return basePose;
        } else {
            // Combat poses: add 100
            return basePose + 100;
        }
    }
    
    /**
     * Get mode string with peaceful/combat prefix
     * @returns {string} Mode string
     */
    getModeString() {
        if (this.isPeaceful) {
            return `peaceful ${this.mode}`;
        } else {
            return `combat ${this.mode}`;
        }
    }
}

module.exports = Character;



