/**
 * SpriteManager.js - Manages sprite loading and caching
 * Following Game.cpp m_pTileSpr[] sprite management logic
 * 
 * In C++, all sprites (tiles, objects, trees, buildings) are loaded into
 * a single array: m_pTileSpr[]
 * 
 * This class provides the same unified sprite management.
 */

class SpriteManager {
    constructor() {
        // C++ equivalent: m_pTileSpr[] array
        // This holds ALL sprites - tiles, objects, trees, buildings
        this.sprites = new Map();  // Map of sprite ID to Sprite instance
        
        // PAK file cache
        this.pakFiles = new Map();  // Map of PAK filename to PakFile instance
        
        // Track sprites that failed to load
        this.failedSprites = new Set();
        
        // Loaders
        this.pakLoader = new PakLoader();
    }
    
    /**
     * Load all PAK files required for map rendering
     * Following Game.cpp MakeTileSpr() calls (lines 3097-3155)
     * @param {Function} progressCallback - Optional callback(current, total, message)
     * @returns {Promise<void>}
     */
    async loadMapSprites(progressCallback = null) {
        // Get all PAK files that contain map sprites (tiles + objects)
        const allPakNames = GEOMETRY_MAPPING.getTilePakNames();
        
        let loadedCount = 0;
        const totalToLoad = allPakNames.length;
        
        for (const pakFile of allPakNames) {
            try {
                if (progressCallback) {
                    progressCallback(loadedCount, totalToLoad, `Loading ${pakFile}...`);
                }
                
                const pakPath = `resources/SPRITES/${pakFile}`;
                const pak = await this.pakLoader.loadPakFile(pakPath);
                
                this.pakFiles.set(pakFile, pak);
                console.log(`✅ Loaded ${pakFile}: ${pak.totalImages} sprites available`);
                
                loadedCount++;
                
            } catch (error) {
                console.warn(`❌ Could not load ${pakFile}:`, error.message);
            }
        }
        
        if (progressCallback) {
            progressCallback(totalToLoad, totalToLoad, 'All PAK files loaded!');
        }
    }
    
    /**
     * Get a sprite by ID (lazy loading)
     * Following C++ m_pTileSpr[spriteId] access pattern
     * @param {number} spriteId - Game sprite ID
     * @returns {Promise<Sprite|null>}
     */
    async getSprite(spriteId) {
        // Check cache first
        if (this.sprites.has(spriteId)) {
            return this.sprites.get(spriteId);
        }
        
        // Check if we already know it failed
        if (this.failedSprites.has(spriteId)) {
            return null;
        }
        
        // Use centralized geometry mapping to find the PAK
        const pakInfo = GEOMETRY_MAPPING.getTilePakInfo(spriteId);
        if (!pakInfo) {
            console.warn(`No PAK mapping for sprite ID ${spriteId}`);
            this.failedSprites.add(spriteId);
            return null;
        }
        
        // Get the PAK file
        const pak = this.pakFiles.get(pakInfo.pakName);
        if (!pak) {
            console.warn(`PAK ${pakInfo.pakName} not loaded for sprite ${spriteId}`);
            this.failedSprites.add(spriteId);
            return null;
        }
        
        console.log(`Loading sprite ${spriteId}: ${pakInfo.pakName}[${pakInfo.pakIndex}]`);
        
        try {
            const imageData = await pak.loadImage(pakInfo.pakIndex);
            const sprite = new Sprite(imageData, `sprite-${spriteId}`);
            
            // Wait for sprite to fully process (including PixiJS texture creation)
            // This ensures pixiFrameTextures are ready before rendering
            await sprite.processOriginal();
            
            // Cache for future use (C++ keeps sprites loaded in m_pTileSpr[])
            this.sprites.set(spriteId, sprite);
            
            return sprite;
        } catch (error) {
            console.error(`❌ Failed to load sprite ${spriteId} from ${pakInfo.pakName}[${pakInfo.pakIndex}]: ${error.message}`);
            this.failedSprites.add(spriteId);
            return null;
        }
    }
    
    /**
     * Get number of loaded sprites
     * @returns {number}
     */
    getLoadedCount() {
        return this.sprites.size;
    }
    
    /**
     * Clear all cached sprites
     * Following C++ cleanup logic
     */
    clear() {
        this.sprites.clear();
        this.failedSprites.clear();
        // Keep PAK files loaded for reuse
    }
    
    /**
     * Clear everything including PAK files
     */
    clearAll() {
        this.sprites.clear();
        this.failedSprites.clear();
        this.pakFiles.clear();
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SpriteManager;
}

