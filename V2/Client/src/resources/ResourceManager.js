/**
 * Resource Manager for Helbreath Web Client
 * Manages loading and caching of all game resources
 */

class ResourceManager {
    constructor() {
        this.pakLoader = new PakLoader();
        this.pakFiles = new Map();
        this.sprites = new Map();
        this.tiles = new Map();
        this.effects = new Map();
        this.audio = new Map();
        this.config = new Map();
        
        this.loadingProgress = 0;
        this.totalResources = 0;
        this.loadedResources = 0;
    }
    
    /**
     * Initialize and load essential resources
     */
    async initialize() {
        HBUtils.log('Initializing Resource Manager...');
        
        try {
            // Load configuration files
            await this.loadConfigs();
            
            HBUtils.log('Resource Manager initialized successfully');
        } catch (error) {
            HBUtils.log(`Resource Manager initialization failed: ${error.message}`, 'error');
            throw error;
        }
    }
    
    /**
     * Load configuration files
     */
    async loadConfigs() {
        // These would load actual config files in production
        HBUtils.log('Loading configuration files...');
        
        // Mock config for now
        this.config.set('game', {
            name: 'Helbreath',
            version: `${HB_CONSTANTS.VERSION.UPPER}.${HB_CONSTANTS.VERSION.LOWER}`
        });
    }
    
    /**
     * Load a PAK file
     * @param {string} name - Resource name
     * @param {string} url - URL to PAK file
     */
    async loadPakFile(name, url) {
        HBUtils.log(`Loading PAK file: ${name}`);
        const pakFile = await this.pakLoader.loadPakFile(url);
        this.pakFiles.set(name, pakFile);
        return pakFile;
    }
    
    /**
     * Load sprite from PAK file
     * @param {string} pakName - PAK file name
     * @param {number} index - Image index in PAK
     * @param {string} spriteName - Name to store sprite under
     */
    async loadSprite(pakName, index, spriteName) {
        const pakFile = this.pakFiles.get(pakName);
        if (!pakFile) {
            throw new Error(`PAK file not loaded: ${pakName}`);
        }
        
        const imageData = await pakFile.loadImage(index);
        const sprite = new Sprite(imageData, spriteName);
        
        // Wait for sprite to fully process (including PixiJS texture creation)
        await sprite.processOriginal();
        
        this.sprites.set(spriteName, sprite);
        
        this.loadedResources++;
        this.updateProgress();
        
        return sprite;
    }
    
    /**
     * Load multiple sprites from a PAK file
     * @param {string} pakName 
     * @param {number} startIndex 
     * @param {number} count 
     * @param {string} namePrefix 
     */
    async loadSpriteRange(pakName, startIndex, count, namePrefix) {
        const sprites = [];
        for (let i = 0; i < count; i++) {
            const index = startIndex + i;
            const name = `${namePrefix}_${index}`;
            try {
                const sprite = await this.loadSprite(pakName, index, name);
                sprites.push(sprite);
            } catch (error) {
                HBUtils.log(`Warning: Could not load sprite ${name}: ${error.message}`, 'warn');
            }
        }
        return sprites;
    }
    
    /**
     * Get a sprite by name
     * @param {string} name 
     */
    getSprite(name) {
        return this.sprites.get(name);
    }
    
    /**
     * Get a PAK file
     * @param {string} name 
     */
    getPakFile(name) {
        return this.pakFiles.get(name);
    }
    
    /**
     * Load audio file
     * @param {string} name 
     * @param {string} url 
     */
    async loadAudio(name, url) {
        // Will be implemented with AudioManager
        HBUtils.log(`Loading audio: ${name} from ${url}`);
        this.loadedResources++;
        this.updateProgress();
    }
    
    /**
     * Update loading progress
     */
    updateProgress() {
        if (this.totalResources > 0) {
            this.loadingProgress = (this.loadedResources / this.totalResources) * 100;
        }
    }
    
    /**
     * Get loading progress (0-100)
     */
    getProgress() {
        return this.loadingProgress;
    }
    
    /**
     * Set total number of resources to load
     */
    setTotalResources(total) {
        this.totalResources = total;
        this.loadedResources = 0;
        this.loadingProgress = 0;
    }
    
    /**
     * Clear all resources
     */
    clear() {
        this.sprites.clear();
        this.tiles.clear();
        this.effects.clear();
        this.audio.clear();
        this.pakFiles.clear();
        this.pakLoader.pakCache.clear();
        
        HBUtils.log('Resource Manager cleared');
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ResourceManager;
}

