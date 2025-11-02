/**
 * EquipmentsSpriteManager for Helbreath Web Client
 * Simplified sprite management for equipment with O(1) lookup
 * 
 * Loads equipment sprites (underwear, armor, weapons, etc.) at initialization
 * Provides efficient sprite lookup by metadata
 */

class EquipmentsSpriteManager {
    constructor() {
        this.pakLoader = new PakLoader();
        
        // Flat Map with composite keys for O(1) lookup
        // Keys: "underwear:gender:style:pose" or "weapon:weaponId:frame", etc.
        this.sprites = new Map();
        
        // Loading statistics
        this.stats = {
            totalLoaded: 0,
            underwearSprites: 0,
            armorSprites: 0,
            weaponSprites: 0,
            shieldSprites: 0,
            helmetSprites: 0,
            mantleSprites: 0,
            bootsSprites: 0,
            pantsSprites: 0,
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
     * Load all equipment sprites
     * @param {Object} options - Loading options { underwear: true, armor: false, ... }
     * @returns {Promise<Object>} - Loading statistics
     */
    async loadAll(options = {}) {
        const defaultOptions = {
            underwear: true,
            weapons: true,
            armor: false,     // TODO
            shields: false,   // TODO
            helmets: false,   // TODO
            mantles: false,   // TODO
            boots: false,     // TODO
            pants: false      // TODO
        };
        
        const opts = { ...defaultOptions, ...options };
        
        console.log('⚔️ EquipmentsSpriteManager: Starting equipment loading...');
        const startTime = performance.now();
        
        // Load each type
        if (opts.underwear) {
            await this.loadAllUnderwearSprites();
        }
        
        if (opts.weapons) {
            await this.loadAllWeaponSprites();
        }
        
        const endTime = performance.now();
        const duration = ((endTime - startTime) / 1000).toFixed(2);
        
        this.isLoaded = true;
        
        console.log(`✅ EquipmentsSpriteManager: Loaded ${this.stats.totalLoaded} sprites in ${duration}s`);
        console.log(`   Underwear: ${this.stats.underwearSprites}, Weapons: ${this.stats.weaponSprites}, Failed: ${this.stats.failedLoads}`);
        
        return { ...this.stats, duration };
    }
    
    /**
     * Load all underwear sprites
     * From EquipmentPakMapping: Mpt.pak and Wpt.pak
     * C++ Game.cpp lines 3423-3430: 12 poses, each sprite contains 8 direction frames
     * Each sprite = one pose with all 8 directions as frames
     */
    async loadAllUnderwearSprites() {
        console.log('👙 Loading underwear sprites...');
        
        const underwearMappings = EQUIPMENT_PAK_MAPPING.underwearMapping;
        
        for (const mapping of underwearMappings) {
            console.log(`  Loading ${mapping.pakName} (${mapping.gender})...`);
            
            const pakPath = `resources/SPRITES/${mapping.pakName}`;
            const pak = await this.pakLoader.loadPakFile(pakPath);
            
            // 8 styles/colors, 12 poses per style = 96 total
            for (let style = 0; style < 8; style++) {
                for (let pose = 0; pose < mapping.poses; pose++) {
                    const pakIndex = pose + (12 * style);
                    
                    // Validate PAK index
                    if (pakIndex >= pak.directory.length || 
                        !pak.directory[pakIndex] ||
                        pak.directory[pakIndex].blockStart === 0) {
                        console.error(`❌ Invalid PAK index ${pakIndex} in ${mapping.pakName}`);
                        this.stats.failedLoads++;
                        continue;
                    }
                    
                    try {
                        // Load sprite image (contains all 8 directions as frames)
                        const imageData = await pak.loadImage(pakIndex);
                        const spriteObj = new Sprite(imageData, `${mapping.pakName}[${pakIndex}]`);
                        
                        // Store with composite key: "underwear:gender:style:pose"
                        // The sprite itself contains all 8 directions as frames
                        const key = this._makeKey('underwear', mapping.gender, style, pose);
                        this.sprites.set(key, spriteObj);
                        
                        this.stats.underwearSprites++;
                        this.stats.totalLoaded++;
                    } catch (error) {
                        console.error(`❌ Failed to load underwear sprite at PAK index ${pakIndex}:`, error);
                        this.stats.failedLoads++;
                    }
                }
            }
        }
        
        console.log(`  ✅ Underwear sprites loaded: ${this.stats.underwearSprites}`);
    }
    
    /**
     * Get underwear sprite
     * @param {string} gender - "male" or "female"
     * @param {number} undiesStyle - Underwear style index (0-15 from appr1 & 0x000F)
     * @param {number} pose - Pose index (0-11)
     * @returns {Sprite|null} - Sprite containing all 8 directions as frames
     */
    getUnderwearSprite(gender, undiesStyle, pose) {
        // Underwear has 8 style/color variations (0-7), 12 poses each
        // Each sprite contains all 8 directions as frames
        const validStyle = Math.min(undiesStyle, 7);  // Only 8 styles loaded (0-7)
        const validPose = Math.min(pose, 11);
        
        const key = this._makeKey('underwear', gender, validStyle, validPose);
        return this.sprites.get(key) || null;
    }
    
    /**
     * Load all weapon sprites
     * From EquipmentPakMapping: Msw.pak (swords), Mbo.pak (bows), etc.
     * Ground truth from pak analysis:
     * - Msw.pak: 672 sprites (12 weapon types × 56 sprites each)
     * - Each weapon type: 7 poses × 8 directions × 8 animation frames
     * - Pose groups: 0=idle peaceful, 1=idle violent, 2=walk peaceful, 3=walk violent, 4=attack violent, 5=being hit, 6=running
     * - Each sprite = one weapon type + one pose + one direction, contains 8 animation frames
     */
    async loadAllWeaponSprites() {
        console.log('⚔️ Loading weapon sprites...');
        
        const weaponPaks = [
            { pakName: 'Msw.pak', startType: 1, endType: 12, gender: 'male' },   // Swords 1-12
            { pakName: 'Mbo.pak', startType: 40, endType: 41, gender: 'male' }   // Bows 40-41
        ];
        
        for (const pakInfo of weaponPaks) {
            console.log(`  Loading ${pakInfo.pakName} (weapon types ${pakInfo.startType}-${pakInfo.endType})...`);
            console.log(`     7 poses × 8 directions × 8 animation frames = 56 sprites per weapon type`);
            
            const pakPath = `resources/SPRITES/${pakInfo.pakName}`;
            const pak = await this.pakLoader.loadPakFile(pakPath);
            
            // Each weapon type has 56 sprites: 7 poses × 8 directions
            for (let weaponType = pakInfo.startType; weaponType <= pakInfo.endType; weaponType++) {
                const weaponOffset = (weaponType - pakInfo.startType) * 56;
                
                // 7 poses (0=idle peaceful, 1=idle violent, 2=walk peaceful, 3=walk violent, 4=attack, 5=hit, 6=run)
                for (let pose = 0; pose < 7; pose++) {
                    // 8 directions per pose
                    for (let direction = 0; direction < 8; direction++) {
                        const pakIndex = weaponOffset + (pose * 8) + direction;
                        
                        // Validate PAK index
                        if (pakIndex >= pak.directory.length || 
                            !pak.directory[pakIndex] ||
                            pak.directory[pakIndex].blockStart === 0) {
                            console.error(`❌ Invalid PAK index ${pakIndex} in ${pakInfo.pakName}`);
                            this.stats.failedLoads++;
                            continue;
                        }
                        
                        try {
                            // Load sprite image (contains 8 animation frames for this direction)
                            const imageData = await pak.loadImage(pakIndex);
                            const spriteObj = new Sprite(imageData, `${pakInfo.pakName}[${pakIndex}]`);
                            
                            // Store with composite key: "weapon:weaponType:pose:direction"
                            // Each sprite contains 8 animation frames
                            const key = this._makeKey('weapon', weaponType, pose, direction);
                            this.sprites.set(key, spriteObj);
                            
                            this.stats.weaponSprites++;
                            this.stats.totalLoaded++;
                        } catch (error) {
                            console.error(`❌ Failed to load weapon sprite at PAK index ${pakIndex}:`, error);
                            this.stats.failedLoads++;
                        }
                    }
                }
            }
        }
        
        console.log(`  ✅ Weapon sprites loaded: ${this.stats.weaponSprites}`);
    }
    
    /**
     * Get weapon sprite
     * @param {number} weaponType - Weapon type (1-12 swords, 40-41 bows, etc.)
     * @param {number} pose - Pose index (0-6)
     * @param {number} direction - Direction (0-7)
     * @returns {Sprite|null} - Sprite containing 8 animation frames for this direction
     */
    getWeaponSprite(weaponType, pose, direction) {
        const validPose = Math.min(pose, 6);  // Weapons have 7 poses (0-6)
        const validDirection = Math.min(direction, 7);
        const key = this._makeKey('weapon', weaponType, validPose, validDirection);
        return this.sprites.get(key) || null;
    }
    
    /**
     * Clear all sprites
     */
    clear() {
        this.sprites.clear();
        this.stats = {
            totalLoaded: 0,
            underwearSprites: 0,
            armorSprites: 0,
            weaponSprites: 0,
            shieldSprites: 0,
            helmetSprites: 0,
            mantleSprites: 0,
            bootsSprites: 0,
            pantsSprites: 0,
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
    module.exports = EquipmentsSpriteManager;
}

