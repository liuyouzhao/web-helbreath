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
            armor: true       // Now implemented!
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
        
        if (opts.armor) {
            await this.loadAllArmorsSprites();
        }
        
        // Load shields (always load shields)
        await this.loadAllShieldSprites();
        
        const endTime = performance.now();
        const duration = ((endTime - startTime) / 1000).toFixed(2);
        
        this.isLoaded = true;
        
        console.log(`✅ EquipmentsSpriteManager: Loaded ${this.stats.totalLoaded} sprites in ${duration}s`);
        console.log(`   Underwear: ${this.stats.underwearSprites}, Weapons: ${this.stats.weaponSprites}, Shields: ${this.stats.shieldSprites}, Armor: ${this.stats.armorSprites || 0}, Failed: ${this.stats.failedLoads}`);
        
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
            // Male Swords (1-19)
            { pakName: 'Msw.pak', startType: 1, endType: 12, gender: 'male' },
            { pakName: 'Msw2.pak', startType: 13, endType: 13, gender: 'male' },  // Sword variant
            { pakName: 'Msw3.pak', startType: 14, endType: 14, gender: 'male' },  // Sword variant
            { pakName: 'Mswx.pak', startType: 15, endType: 15, gender: 'male' },  // Special sword
            // Male Axes (20-26)
            { pakName: 'MAxe1.pak', startType: 20, endType: 20, gender: 'male' },
            { pakName: 'MAxe2.pak', startType: 21, endType: 21, gender: 'male' },
            { pakName: 'MAxe3.pak', startType: 22, endType: 22, gender: 'male' },
            { pakName: 'MAxe4.pak', startType: 23, endType: 23, gender: 'male' },
            { pakName: 'MAxe5.pak', startType: 24, endType: 24, gender: 'male' },
            { pakName: 'MPickAxe1.pak', startType: 25, endType: 25, gender: 'male' },  // Pick Axe
            { pakName: 'MAxe6.pak', startType: 26, endType: 26, gender: 'male' },
            // Male Hammers (30-32)
            { pakName: 'MHammer.pak', startType: 30, endType: 30, gender: 'male' },
            { pakName: 'MBHammer.pak', startType: 31, endType: 31, gender: 'male' },
            { pakName: 'MBabHammer.pak', startType: 32, endType: 32, gender: 'male' },
            // Male Special Weapons
            { pakName: 'MBShadowSword.pak', startType: 33, endType: 33, gender: 'male' },
            // Male Wands/Staves (34-37)
            { pakName: 'MBerserkWand.pak', startType: 34, endType: 34, gender: 'male' },
            { pakName: 'MStaff1.pak', startType: 35, endType: 35, gender: 'male' },
            { pakName: 'MStaff2.pak', startType: 36, endType: 36, gender: 'male' },
            { pakName: 'MStaff3.pak', startType: 37, endType: 37, gender: 'male' },
            { pakName: 'MReMagicWand.pak', startType: 38, endType: 38, gender: 'male' },
            { pakName: 'MLightBlade.pak', startType: 39, endType: 39, gender: 'male' },
            // Male Bows (40-44)
            { pakName: 'Mbo.pak', startType: 40, endType: 41, gender: 'male' },
            { pakName: 'MFireBow.pak', startType: 42, endType: 42, gender: 'male' },
            { pakName: 'MDirectBow.pak', startType: 43, endType: 43, gender: 'male' },
            { pakName: 'MStormBringer.pak', startType: 44, endType: 44, gender: 'male' },
            // Male Kloness Weapons
            { pakName: 'MKlonessAxe.pak', startType: 45, endType: 45, gender: 'male' },
            { pakName: 'MKlonessBlade.pak', startType: 46, endType: 46, gender: 'male' },
            { pakName: 'MKlonessWand.pak', startType: 47, endType: 47, gender: 'male' },
            { pakName: 'MKlonessAstock.pak', startType: 48, endType: 48, gender: 'male' },
            
            // Female Swords (1-19)
            { pakName: 'Wsw.pak', startType: 1, endType: 12, gender: 'female' },
            { pakName: 'Wsw2.pak', startType: 13, endType: 13, gender: 'female' },
            { pakName: 'Wsw3.pak', startType: 14, endType: 14, gender: 'female' },
            { pakName: 'Wswx.pak', startType: 15, endType: 15, gender: 'female' },
            // Female Axes (20-26)
            { pakName: 'WAxe1.pak', startType: 20, endType: 20, gender: 'female' },
            { pakName: 'WAxe2.pak', startType: 21, endType: 21, gender: 'female' },
            { pakName: 'WAxe3.pak', startType: 22, endType: 22, gender: 'female' },
            { pakName: 'WAxe4.pak', startType: 23, endType: 23, gender: 'female' },
            { pakName: 'WAxe5.pak', startType: 24, endType: 24, gender: 'female' },
            { pakName: 'WPickAxe1.pak', startType: 25, endType: 25, gender: 'female' },
            { pakName: 'WAxe6.pak', startType: 26, endType: 26, gender: 'female' },
            // Female Hammers (30-32)
            { pakName: 'WHammer.pak', startType: 30, endType: 30, gender: 'female' },
            { pakName: 'WBHammer.pak', startType: 31, endType: 31, gender: 'female' },
            { pakName: 'WBabHammer.pak', startType: 32, endType: 32, gender: 'female' },
            // Female Special Weapons
            { pakName: 'WBShadowSword.pak', startType: 33, endType: 33, gender: 'female' },
            // Female Wands/Staves (34-37)
            { pakName: 'WBerserkWand.pak', startType: 34, endType: 34, gender: 'female' },
            { pakName: 'WStaff1.pak', startType: 35, endType: 35, gender: 'female' },
            { pakName: 'WStaff2.pak', startType: 36, endType: 36, gender: 'female' },
            { pakName: 'WStaff3.pak', startType: 37, endType: 37, gender: 'female' },
            { pakName: 'WReMagicWand.pak', startType: 38, endType: 38, gender: 'female' },
            { pakName: 'WLightBlade.pak', startType: 39, endType: 39, gender: 'female' },
            // Female Bows (40-44)
            { pakName: 'Wbo.pak', startType: 40, endType: 41, gender: 'female' },
            { pakName: 'WFireBow.pak', startType: 42, endType: 42, gender: 'female' },
            { pakName: 'WDirectBow.pak', startType: 43, endType: 43, gender: 'female' },
            { pakName: 'WStormbringer.pak', startType: 44, endType: 44, gender: 'female' },
            // Female Kloness Weapons
            { pakName: 'WKlonessAxe.pak', startType: 45, endType: 45, gender: 'female' },
            { pakName: 'WKlonessBlade.pak', startType: 46, endType: 46, gender: 'female' },
            { pakName: 'WKlonessWand.pak', startType: 47, endType: 47, gender: 'female' },
            { pakName: 'WKlonessAstock.pak', startType: 48, endType: 48, gender: 'female' }
        ];
        
        for (const pakInfo of weaponPaks) {
            console.log(`  Loading ${pakInfo.pakName} (weapon types ${pakInfo.startType}-${pakInfo.endType})...`);
            console.log(`     7 poses × 8 directions × 8 animation frames = 56 sprites per weapon type`);
            
            const pakPath = `resources/SPRITES/${pakInfo.pakName}`;
            const pak = await this.pakLoader.loadPakFile(pakPath);
            
            // Each weapon type has 56 sprites: 7 poses × 8 directions
            const weaponCount = (pakInfo.endType - pakInfo.startType + 1);
            for (let weaponIdx = 0; weaponIdx < weaponCount; weaponIdx++) {
                const weaponType = pakInfo.startType + weaponIdx;
                const weaponOffset = weaponIdx * 56;
                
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
                            
                            // Create sprite with black pixel filtering enabled
                            // This fixes buggy weapon sprites (Axes, PickAxe) that have black body masks
                            const spriteObj = new Sprite(imageData, `${pakInfo.pakName}[${pakIndex}]`, {
                                filterBlackPixels: true,
                                colorMapper: ColorMapper.WEAPON_COLOR_OFFSETS
                            });
                            
                            // Store with composite key: "weapon:gender:weaponType:pose:direction"
                            // Each sprite contains 8 animation frames
                            const key = this._makeKey('weapon', pakInfo.gender, weaponType, pose, direction);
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
     * Load all armor/clothing sprites
     * Armor structure: Each piece has 12 frames (one per pose), each frame contains all 8 directions
     * Categories: Body Armor, Helmets, Mantles, Leggings, Boots, Hauberks
     */
    async loadAllArmorsSprites() {
        console.log('🛡️ Loading armor/clothing sprites...');
        
        this.stats.armorSprites = 0;
        
        const armorPaks = [
            // MALE ARMOR
            // Body Armor (12 frames per piece)
            { pakName: 'MLarmor.pak', type: 'armor', id: 1, gender: 'male', category: 'body' },
            { pakName: 'MCMail.pak', type: 'armor', id: 2, gender: 'male', category: 'body' },
            { pakName: 'MSMail.pak', type: 'armor', id: 3, gender: 'male', category: 'body' },
            { pakName: 'MPMail.pak', type: 'armor', id: 4, gender: 'male', category: 'body' },
            { pakName: 'MHauberk.pak', type: 'armor', id: 5, gender: 'male', category: 'body' },
            
            // Male Helmets (12 frames per piece)
            { pakName: 'MHelm1.pak', type: 'armor', id: 1, gender: 'male', category: 'helmet' },
            { pakName: 'MHelm2.pak', type: 'armor', id: 2, gender: 'male', category: 'helmet' },
            { pakName: 'MHelm3.pak', type: 'armor', id: 3, gender: 'male', category: 'helmet' },
            { pakName: 'MHelm4.pak', type: 'armor', id: 4, gender: 'male', category: 'helmet' },
            { pakName: 'NMHelm1.pak', type: 'armor', id: 5, gender: 'male', category: 'helmet' },  // Horn/Wing helms
            { pakName: 'NMHelm2.pak', type: 'armor', id: 6, gender: 'male', category: 'helmet' },
            { pakName: 'NMHelm3.pak', type: 'armor', id: 7, gender: 'male', category: 'helmet' },
            { pakName: 'NMHelm4.pak', type: 'armor', id: 8, gender: 'male', category: 'helmet' },
            { pakName: 'MHHelm1.pak', type: 'armor', id: 9, gender: 'male', category: 'helmet' },   // Heavy helms
            { pakName: 'MHHelm2.pak', type: 'armor', id: 10, gender: 'male', category: 'helmet' },
            { pakName: 'MHCap1.pak', type: 'armor', id: 11, gender: 'male', category: 'helmet' },
            { pakName: 'MHCap2.pak', type: 'armor', id: 12, gender: 'male', category: 'helmet' },
            { pakName: 'MHHelm3.pak', type: 'armor', id: 13, gender: 'male', category: 'helmet' },  // Executor helm
            
            // Male Mantles (12 frames per piece)
            { pakName: 'Mmantle01.pak', type: 'armor', id: 1, gender: 'male', category: 'mantle' },
            { pakName: 'Mmantle02.pak', type: 'armor', id: 2, gender: 'male', category: 'mantle' },
            { pakName: 'Mmantle03.pak', type: 'armor', id: 3, gender: 'male', category: 'mantle' },
            { pakName: 'Mmantle04.pak', type: 'armor', id: 4, gender: 'male', category: 'mantle' },
            { pakName: 'Mmantle05.pak', type: 'armor', id: 5, gender: 'male', category: 'mantle' },
            { pakName: 'Mmantle06.pak', type: 'armor', id: 6, gender: 'male', category: 'mantle' },
            
            // Male Under-Armor / Shirts (Berks - 12 frames per piece)
            { pakName: 'MShirt.pak', type: 'armor', id: 1, gender: 'male', category: 'shirt' },
            { pakName: 'MHauberk.pak', type: 'armor', id: 2, gender: 'male', category: 'shirt' },
            { pakName: 'MHHauberk1.pak', type: 'armor', id: 3, gender: 'male', category: 'shirt' },
            { pakName: 'MHHauberk2.pak', type: 'armor', id: 4, gender: 'male', category: 'shirt' },
            { pakName: 'MHHauberk3.pak', type: 'armor', id: 6, gender: 'male', category: 'shirt' },
            
            // Male Leggings (12 frames per piece)
            { pakName: 'MTrouser.pak', type: 'armor', id: 1, gender: 'male', category: 'legs' },
            { pakName: 'MHTrouser.pak', type: 'armor', id: 2, gender: 'male', category: 'legs' },
            { pakName: 'MCHoses.pak', type: 'armor', id: 3, gender: 'male', category: 'legs' },
            { pakName: 'MLeggings.pak', type: 'armor', id: 4, gender: 'male', category: 'legs' },
            { pakName: 'MHLeggings1.pak', type: 'armor', id: 5, gender: 'male', category: 'legs' },
            { pakName: 'MHLeggings2.pak', type: 'armor', id: 6, gender: 'male', category: 'legs' },
            { pakName: 'MHLeggings3.pak', type: 'armor', id: 8, gender: 'male', category: 'legs' },
            
            // Male Boots (12 frames per piece)
            { pakName: 'MShoes.pak', type: 'armor', id: 1, gender: 'male', category: 'boots' },
            { pakName: 'MLBoots.pak', type: 'armor', id: 2, gender: 'male', category: 'boots' },
            
            // FEMALE ARMOR
            // Female Body Armor
            { pakName: 'WBodice1.pak', type: 'armor', id: 1, gender: 'female', category: 'body' },
            { pakName: 'WBodice2.pak', type: 'armor', id: 2, gender: 'female', category: 'body' },
            { pakName: 'WLarmor.pak', type: 'armor', id: 3, gender: 'female', category: 'body' },
            { pakName: 'WCMail.pak', type: 'armor', id: 4, gender: 'female', category: 'body' },
            { pakName: 'WSMail.pak', type: 'armor', id: 5, gender: 'female', category: 'body' },
            { pakName: 'WPMail.pak', type: 'armor', id: 6, gender: 'female', category: 'body' },
            { pakName: 'WHauberk.pak', type: 'armor', id: 7, gender: 'female', category: 'body' },
            
            // Female Helmets
            { pakName: 'WHelm1.pak', type: 'armor', id: 1, gender: 'female', category: 'helmet' },
            { pakName: 'WHelm4.pak', type: 'armor', id: 4, gender: 'female', category: 'helmet' },
            { pakName: 'NWHelm1.pak', type: 'armor', id: 5, gender: 'female', category: 'helmet' },  // Horn/Wing helms
            { pakName: 'NWHelm2.pak', type: 'armor', id: 6, gender: 'female', category: 'helmet' },
            { pakName: 'NWHelm3.pak', type: 'armor', id: 7, gender: 'female', category: 'helmet' },
            { pakName: 'NWHelm4.pak', type: 'armor', id: 8, gender: 'female', category: 'helmet' },
            { pakName: 'WHHelm1.pak', type: 'armor', id: 9, gender: 'female', category: 'helmet' },  // Heavy helms
            { pakName: 'WHHelm2.pak', type: 'armor', id: 10, gender: 'female', category: 'helmet' },
            { pakName: 'WHCap1.pak', type: 'armor', id: 11, gender: 'female', category: 'helmet' },
            { pakName: 'WHCap2.pak', type: 'armor', id: 12, gender: 'female', category: 'helmet' },
            { pakName: 'WHHelm3.pak', type: 'armor', id: 13, gender: 'female', category: 'helmet' },  // Executor helm
            
            // Female Mantles
            { pakName: 'Wmantle01.pak', type: 'armor', id: 1, gender: 'female', category: 'mantle' },
            { pakName: 'Wmantle02.pak', type: 'armor', id: 2, gender: 'female', category: 'mantle' },
            { pakName: 'Wmantle03.pak', type: 'armor', id: 3, gender: 'female', category: 'mantle' },
            { pakName: 'Wmantle04.pak', type: 'armor', id: 4, gender: 'female', category: 'mantle' },
            { pakName: 'Wmantle05.pak', type: 'armor', id: 5, gender: 'female', category: 'mantle' },
            { pakName: 'Wmantle06.pak', type: 'armor', id: 6, gender: 'female', category: 'mantle' },
            
            // Female Under-Armor / Shirts
            { pakName: 'WChemiss.pak', type: 'armor', id: 1, gender: 'female', category: 'shirt' },
            { pakName: 'WShirt.pak', type: 'armor', id: 2, gender: 'female', category: 'shirt' },
            { pakName: 'WHauberk.pak', type: 'armor', id: 3, gender: 'female', category: 'shirt' },
            { pakName: 'WHHauberk1.pak', type: 'armor', id: 4, gender: 'female', category: 'shirt' },
            { pakName: 'WHHauberk2.pak', type: 'armor', id: 5, gender: 'female', category: 'shirt' },
            { pakName: 'WHHauberk3.pak', type: 'armor', id: 6, gender: 'female', category: 'shirt' },
            
            // Female Leggings/Skirts
            { pakName: 'WTrouser.pak', type: 'armor', id: 1, gender: 'female', category: 'legs' },
            { pakName: 'WHTrouser.pak', type: 'armor', id: 2, gender: 'female', category: 'legs' },
            { pakName: 'WCHoses.pak', type: 'armor', id: 4, gender: 'female', category: 'legs' },
            { pakName: 'WLeggings.pak', type: 'armor', id: 5, gender: 'female', category: 'legs' },
            { pakName: 'WHLeggings1.pak', type: 'armor', id: 6, gender: 'female', category: 'legs' },
            { pakName: 'WHLeggings2.pak', type: 'armor', id: 7, gender: 'female', category: 'legs' },
            { pakName: 'WSkirt.pak', type: 'armor', id: 3, gender: 'female', category: 'legs' },
            
            // Female Boots
            { pakName: 'WShoes.pak', type: 'armor', id: 1, gender: 'female', category: 'boots' },
            { pakName: 'WLBoots.pak', type: 'armor', id: 2, gender: 'female', category: 'boots' }
        ];
        
        for (const pakInfo of armorPaks) {
            console.log(`  Loading ${pakInfo.pakName} (${pakInfo.category})...`);
            
            try {
                const pakPath = `resources/SPRITES/${pakInfo.pakName}`;
                const pak = await this.pakLoader.loadPakFile(pakPath);
                
                // Armor pieces have 12 poses (one sprite per pose)
                // Each sprite contains all 8 directions as frames
                for (let pose = 0; pose < 12; pose++) {
                    const pakIndex = pose;
                    
                    // Validate PAK index
                    if (pakIndex >= pak.directory.length || 
                        !pak.directory[pakIndex] ||
                        pak.directory[pakIndex].blockStart === 0) {
                        continue;
                    }
                    
                    try {
                        // Load sprite image (contains 8 direction frames)
                        const imageData = await pak.loadImage(pakIndex);
                        
                        // Mantles have 1-pixel dirty borders on some frames - crop them out
                        const options = {
                            colorMapper: ColorMapper.EQUIPMENT_COLOR_OFFSETS
                        };
                        
                        // Mantles have dirty 1px borders - clear them
                        if (pakInfo.category === 'mantle') {
                            options.clearBorder = 1;
                            if(pakInfo.pakName === 'Mmantle03.pak')
                                options.filterBlackPixels = true;
                        }
                        
                        const spriteObj = new Sprite(imageData, `${pakInfo.pakName}[${pakIndex}]`, options);
                        
                        // Store with composite key: "armor:gender:category:armorId:pose"
                        const key = this._makeKey('armor', pakInfo.gender, pakInfo.category, pakInfo.id, pose);
                        this.sprites.set(key, spriteObj);
                        
                        this.stats.armorSprites++;
                        this.stats.totalLoaded++;
                    } catch (error) {
                        console.error(`❌ Failed to load armor sprite at PAK index ${pakIndex}:`, error);
                        this.stats.failedLoads++;
                    }
                }
                
            } catch (error) {
                console.error(`❌ Failed to load armor PAK ${pakInfo.pakName}:`, error);
                this.stats.failedLoads++;
            }
        }
        
        console.log(`  ✅ Armor sprites loaded: ${this.stats.armorSprites}`);
    }
    
    /**
     * Load all shield sprites
     * Shield structure:
     * - Total 63 sprites in PAK file
     * - Every 7 sprites = 1 shield type
     * - 7 poses per shield type (peaceful idle, combat idle, peaceful walk, combat walk, combat attack, being hit, running)
     * - Skip indices 21-27 (pure black images)
     * - Skip indices 35-41 (wrong images)
     * - 9 shield types total
     */
    async loadAllShieldSprites() {
        console.log('🛡️ Loading shield sprites...');
        
        const shieldPaks = [
            { pakName: 'Msh.pak', gender: 'male' },
            { pakName: 'Wsh.pak', gender: 'female' }
        ];
        
        for (const pakInfo of shieldPaks) {
            console.log(`  Loading ${pakInfo.pakName} (${pakInfo.gender} shields)...`);
            
            const pakPath = `resources/SPRITES/${pakInfo.pakName}`;
            const pak = await this.pakLoader.loadPakFile(pakPath);
            
            // 9 shield types × 7 poses = 63 total sprites
            // But we skip some bad indices
            const skipRanges = [
                { start: 21, end: 27 },  // Pure black images
                { start: 35, end: 41 }   // Wrong images
            ];
            
            for (let shieldType = 1; shieldType <= 9; shieldType++) {
                for (let pose = 0; pose < 7; pose++) {
                    const pakIndex = (shieldType - 1) * 7 + pose;
                    
                    // Check if this index should be skipped
                    let shouldSkip = false;
                    for (const range of skipRanges) {
                        if (pakIndex >= range.start && pakIndex <= range.end) {
                            shouldSkip = true;
                            break;
                        }
                    }
                    
                    if (shouldSkip) {
                        console.log(`  ⏭️  Skipping PAK index ${pakIndex} (blacklisted)`);
                        continue;
                    }
                    
                    // Validate PAK index
                    if (pakIndex >= pak.directory.length || 
                        !pak.directory[pakIndex] ||
                        pak.directory[pakIndex].blockStart === 0) {
                        console.error(`❌ Invalid PAK index ${pakIndex} in ${pakInfo.pakName}`);
                        this.stats.failedLoads++;
                        continue;
                    }
                    
                    try {
                        // Load sprite image (shields have single frame per pose, no directions)
                        const imageData = await pak.loadImage(pakIndex);
                        
                        // Create sprite with black pixel filtering enabled
                        const spriteObj = new Sprite(imageData, `${pakInfo.pakName}[${pakIndex}]`, {
                            filterBlackPixels: true,
                            colorMapper: ColorMapper.EQUIPMENT_COLOR_OFFSETS
                        });
                        
                        // Store with composite key: "shield:gender:shieldType:pose"
                        const key = this._makeKey('shield', pakInfo.gender, shieldType, pose);
                        this.sprites.set(key, spriteObj);
                        
                        this.stats.shieldSprites++;
                        this.stats.totalLoaded++;
                    } catch (error) {
                        console.error(`❌ Failed to load shield sprite at PAK index ${pakIndex}:`, error);
                        this.stats.failedLoads++;
                    }
                }
            }
        }
        
        console.log(`  ✅ Shield sprites loaded: ${this.stats.shieldSprites}`);
    }
    
    /**
     * Get armor sprite
     * @param {string} gender - "male" or "female"
     * @param {string} category - "body", "helmet", "mantle", "legs", "boots"
     * @param {number} armorId - Armor piece ID (1-N)
     * @param {number} pose - Pose index (0-11)
     * @returns {Sprite|null} - Sprite containing 8 direction frames
     */
    getArmorSprite(gender, category, armorId, pose) {
        const validPose = Math.min(pose, 11);  // Armor has 12 poses (0-11)
        const key = this._makeKey('armor', gender, category, armorId, validPose);
        return this.sprites.get(key) || null;
    }
    
    /**
     * Get weapon sprite
     * @param {string} gender - "male" or "female"
     * @param {number} weaponType - Weapon type (1-48)
     * @param {number} pose - Pose index (0-6)
     * @param {number} direction - Direction (0-7)
     * @returns {Sprite|null} - Sprite containing 8 animation frames for this direction
     */
    getWeaponSprite(gender, weaponType, pose, direction) {
        const validPose = Math.min(pose, 6);  // Weapons have 7 poses (0-6)
        const validDirection = Math.min(direction, 7);
        const key = this._makeKey('weapon', gender, weaponType, validPose, validDirection);
        return this.sprites.get(key) || null;
    }
    
    /**
     * Get shield sprite for specific type and pose
     * @param {string} gender - "male" or "female"
     * @param {number} shieldType - Shield type (1-9)
     * @param {number} pose - Pose index (0-6)
     * @returns {Sprite|null} - Shield sprite
     */
    getShieldSprite(gender, shieldType, pose) {
        const validPose = Math.min(pose, 6);  // Shields have 7 poses (0-6)
        const key = this._makeKey('shield', gender, shieldType, validPose);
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

