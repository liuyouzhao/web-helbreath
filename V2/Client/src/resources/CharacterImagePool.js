/**
 * CharacterSpriteManager for Helbreath Web Client
 * Simplified sprite management with O(1) lookup
 * 
 * Loads all character sprites (bodies and hair) at initialization
 * Provides efficient sprite lookup by metadata (type, gender, skin, pose, direction)
 */
class CharacterSpriteManager {
    constructor() {
        this.pakLoader = new PakLoader();
        
        // Flat Map with composite keys for O(1) lookup
        // Keys: "body:gender:skin:pose:direction" or "hair:gender:pose"
        this.sprites = new Map();
        
        // Loading statistics
        this.stats = {
            totalLoaded: 0,
            bodySprites: 0,
            hairSprites: 0,
            failedLoads: 0
        };
        
        this.isLoaded = false;
    }
    
    /**
     * Generate composite key for sprite lookup
     * @private
     */
    _makeKey(...parts) {
        return parts.join(':');
    }
    
    /**
     * Load all character sprites (bodies and hair)
     * @returns {Promise<Object>} - Loading statistics
     */
    async loadAll() {
        console.log('🎨 CharacterSpriteManager: Loading all character sprites...');
        const startTime = performance.now();
        
        // Load bodies and hair
        await this.loadAllBodySprites();
        await this.loadAllHairSprites();
        
        const endTime = performance.now();
        const duration = ((endTime - startTime) / 1000).toFixed(2);
        
        this.isLoaded = true;
        
        console.log(`✅ CharacterSpriteManager: Loaded ${this.stats.totalLoaded} sprites in ${duration}s`);
        console.log(`   Bodies: ${this.stats.bodySprites}, Hair: ${this.stats.hairSprites}, Failed: ${this.stats.failedLoads}`);
        
        return { ...this.stats, duration };
    }
    
    /**
     * Load all body sprites
     * From Game.cpp: Each body PAK contains 96 images (12 poses × 8 directions)
     * 6 types × 96 images = 576 sprites total
     */
    async loadAllBodySprites() {
        console.log('👤 Loading body sprites...');
        
        const bodyMappings = CHARACTER_PAK_MAPPING.getMappingsByType('body');
        
        for (const mapping of bodyMappings) {
            console.log(`  Loading ${mapping.pakName} (${mapping.gender}/${mapping.skin})...`);
            
            const pakPath = `resources/SPRITES/${mapping.pakName}`;
            const pak = await this.pakLoader.loadPakFile(pakPath);
            
            // Load all 96 images from PAK (12 poses × 8 directions)
            for (let pose = 0; pose < mapping.poses; pose++) {
                for (let dir = 0; dir < mapping.directions; dir++) {
                    const pakIndex = pose * mapping.directions + dir;
                    
                    // Validate PAK index
                    if (pakIndex >= pak.directory.length || 
                        !pak.directory[pakIndex] ||
                        pak.directory[pakIndex].blockStart === 0) {
                        console.error(`❌ Invalid PAK index ${pakIndex} in ${mapping.pakName}`);
                        this.stats.failedLoads++;
                        continue;
                    }
                    
                    try {
                        // Load sprite image
                        const imageData = await pak.loadImage(pakIndex);
                        const sprite = new Sprite(imageData, mapping.pakName);
                        
                        // Store with composite key: "body:gender:skin:pose:direction"
                        const key = this._makeKey('body', mapping.gender, mapping.skin, pose, dir);
                        this.sprites.set(key, sprite);
                        
                        this.stats.bodySprites++;
                        this.stats.totalLoaded++;
                    } catch (error) {
                        console.error(`❌ Failed to load sprite at PAK index ${pakIndex}:`, error);
                        this.stats.failedLoads++;
                    }
                }
            }
        }
        
        console.log(`  ✅ Body sprites loaded: ${this.stats.bodySprites}`);
    }
    
    /**
     * Load all hair sprites
     * CORRECTED: 8 hair styles × 12 poses = 96 images per PAK (NOT 12 styles × 8 poses!)
     * 2 gender types × 96 images = 192 sprites total
     * 
     * PAK structure: Need to determine correct formula through testing
     * Each sprite = ONE image = ONE hair style at ONE pose
     */
    async loadAllHairSprites() {
        console.log('💇 Loading hair sprites...');
        
        const hairMappings = CHARACTER_PAK_MAPPING.getMappingsByType('hair');
        
        for (const mapping of hairMappings) {
            console.log(`  Loading ${mapping.pakName} (${mapping.gender})...`);
            
            const pakPath = `resources/SPRITES/${mapping.pakName}`;
            const pak = await this.pakLoader.loadPakFile(pakPath);
            
            // Load all 96 images from PAK
            // CORRECTED: 8 hair styles × 12 poses = 96 total
            // PAK index formula: TBD (testing needed)
            for (let hairStyle = 0; hairStyle < mapping.styles; hairStyle++) {
                for (let pose = 0; pose < mapping.poses; pose++) {
                    const pakIndex = pose + (12 * hairStyle);
                    
                    // Validate PAK index
                    if (pakIndex >= pak.directory.length || 
                        !pak.directory[pakIndex] ||
                        pak.directory[pakIndex].blockStart === 0) {
                        console.error(`❌ Invalid PAK index ${pakIndex} in ${mapping.pakName}`);
                        this.stats.failedLoads++;
                        continue;
                    }
                    
                    try {
                        // Load sprite image - ONE image = ONE hair style at ONE pose
                        const imageData = await pak.loadImage(pakIndex);
                        const sprite = new Sprite(imageData, mapping.pakName, {tint: ColorMapper.HAIR_COLOR_OFFSETS});
                        
                        // Store with composite key: "hair:gender:hairStyle:pose"
                        const key = this._makeKey('hair', mapping.gender, hairStyle, pose);
                        this.sprites.set(key, sprite);
                        
                        this.stats.hairSprites++;
                        this.stats.totalLoaded++;
                    } catch (error) {
                        console.error(`❌ Failed to load hair sprite at PAK index ${pakIndex}:`, error);
                        this.stats.failedLoads++;
                    }
                }
            }
        }
        
        console.log(`  ✅ Hair sprites loaded: ${this.stats.hairSprites}`);
    }
    
    /**
     * Get body sprite
     * O(1) lookup by metadata
     * 
     * @param {string} gender - "male" or "female"
     * @param {string} skin - "black", "white", or "yellow"
     * @param {number} pose - Pose index (0-14)
     * @param {number} direction - Direction (0-7)
     * @returns {Sprite|null}
     */
    getBodySprite(gender, skin, pose, direction) {
        const key = this._makeKey('body', gender, skin, pose, direction);
        return this.sprites.get(key) || null;
    }
    
    /**
     * Get hair sprite
     * O(1) lookup by metadata
     * 
     * @param {string} gender - "male" or "female"
     * @param {number} hairStyle - Hair style index (0-7, from character.appr1)
     * @param {number} pose - Pose index (0-11)
     * @returns {Sprite|null}
     */
    getHairSprite(gender, hairStyle, pose) {
        // Direct lookup using composite key
        // Key format: "hair:gender:hairStyle:pose"
        const key = this._makeKey('hair', gender, hairStyle, pose);
        return this.sprites.get(key) || null;
    }
    
    /**
     * Get sprite by character object (convenience method)
     * @param {Character} character
     * @param {number} pose - Optional pose override
     * @param {number} direction - Optional direction override
     * @returns {Sprite|null}
     */
    getBodySpriteByCharacter(character, pose = null, direction = null) {
        const actualPose = pose !== null ? pose : character.currentPose;
        const actualDirection = direction !== null ? direction : character.direction;
        
        return this.getBodySprite(
            character.gender,
            character.skin,
            actualPose,
            actualDirection
        );
    }
    
    /**
     * Check if a body sprite exists
     * @param {string} gender
     * @param {string} skin
     * @param {number} pose
     * @param {number} direction
     * @returns {boolean}
     */
    hasBodySprite(gender, skin, pose, direction) {
        const key = this._makeKey('body', gender, skin, pose, direction);
        return this.sprites.has(key);
    }
    
    /**
     * Check if a hair sprite exists
     * @param {string} gender - "male" or "female"
     * @param {number} hairStyle - Hair style index (0-7)
     * @param {number} pose - Pose index (0-11)
     * @returns {boolean}
     */
    hasHairSprite(gender, hairStyle, pose) {
        const key = this._makeKey('hair', gender, hairStyle, pose);
        return this.sprites.has(key);
    }
    
    /**
     * Clear all sprites
     */
    clear() {
        this.sprites.clear();
        this.stats = {
            totalLoaded: 0,
            bodySprites: 0,
            hairSprites: 0,
            failedLoads: 0
        };
        this.isLoaded = false;
    }
    
    /**
     * Get total sprite count
     * @returns {number}
     */
    size() {
        return this.sprites.size;
    }
    
    /**
     * Get loading statistics
     * @returns {Object}
     */
    getStats() {
        return { ...this.stats, isLoaded: this.isLoaded };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CharacterSpriteManager;
}

