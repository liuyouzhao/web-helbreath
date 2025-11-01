/**
 * CharacterRenderer for Helbreath Web Client  
 * EXACT port from Sources/Client/Game.cpp lines 8800-8888
 * Handles complete character rendering including body and all equipment
 */

class CharacterRenderer {
    constructor() {
        this.pakLoader = new PakLoader();
        this.equipmentSystem = new EquipmentSystem();
        this.colorMapper = new ColorMapper();
        this.equipmentPakNames = new EquipmentPakNames();
        
        // Loaded sprites cache: spriteId -> Sprite object
        this.spriteCache = new Map();
        
        // Mantle drawing order per direction (C++ _cMantleDrawingOrder line 20)
        // C++ array: {0, 1, 1, 1, 0, 0, 0, 2, 2} indexed by _tmp_cDir (1-8)
        // JS array for directions 0-7:
        this.mantleDrawOrder = [1, 1, 1, 0, 0, 0, 2, 2]; // For directions 0-7
    }
    
    /**
     * Load body sprites for a specific pose (8 directions)
     * @param {Character} character
     * @param {number} pose - Pose index (0-14)
     */
    async loadBodySpritesForPose(character, pose) {
        const spriteId = character.getBodySpriteId(pose);
        const pakInfo = SPRITE_MAPPING.getCharacterPakInfo(spriteId);
        
        if (!pakInfo) {
            throw new Error(`No PAK mapping for body sprite ID ${spriteId} (pose ${pose})`);
        }
        
        const pakPath = `resources/SPRITES/${pakInfo.pakName}`;
        const pak = await this.pakLoader.loadPakFile(pakPath);
        
        console.log(`🎭 Loading pose ${pose}: ${pakInfo.pakName} starting at PAK index ${pakInfo.pakIndex}`);
        console.log(`   Sprite ID range: ${spriteId} - ${spriteId + 7}`);
        
        // Initialize array for this pose if needed
        if (!character.bodySprites[pose]) {
            character.bodySprites[pose] = new Array(8).fill(null);
        }
        
        // Load all 8 direction sprites for this pose
        for (let dir = 0; dir < 8; dir++) {
            const spriteIndex = pakInfo.pakIndex + dir;
            
            if (spriteIndex >= pak.directory.length ||
                !pak.directory[spriteIndex] ||
                pak.directory[spriteIndex].blockStart === 0) {
                console.error(`❌ Invalid sprite at PAK index ${spriteIndex} for pose ${pose} dir ${dir}`);
                console.error(`   PAK has ${pak.directory.length} sprites, index ${spriteIndex} is out of range or invalid`);
                continue;
            }
            
            const imageData = await pak.loadImage(spriteIndex);
            character.bodySprites[pose][dir] = new Sprite(imageData, pakInfo.pakName);
        }
        
        const loadedCount = character.bodySprites[pose].filter(s => s !== null).length;
        console.log(`✅ Pose ${pose} loaded: ${loadedCount}/8 directions from ${pakInfo.pakName}`);
        
        if (loadedCount < 8) {
            console.error(`⚠️ WARNING: Only ${loadedCount}/8 directions loaded for pose ${pose}!`);
            console.error(`   This means PAK indices ${pakInfo.pakIndex}-${pakInfo.pakIndex+7} may be invalid`);
        }
    }
    
    /**
     * Load body sprites for current animation mode
     * Loads all required poses for the current mode
     */
    async loadBodySprites(character) {
        // Load current pose
        await this.loadBodySpritesForPose(character, character.currentPose);
        
        // Pre-load related poses for smooth transitions
        const hasWeapon = (character.appr2 & 0xF000) !== 0;
        const weaponType = (character.appr2 & 0x0FF0) >> 4;
        const isBow = (weaponType >= 40 && weaponType <= 59);
        
        // Pre-load idle pose
        const idlePose = !hasWeapon ? 5 : (isBow ? 7 : 6);
        if (idlePose !== character.currentPose && !character.bodySprites[idlePose]) {
            await this.loadBodySpritesForPose(character, idlePose);
        }
    }
    
    /**
     * Map equipment sprite ID to PAK file and index
     * Based on C++ sprite ID definitions
     */
    mapEquipmentSpriteToPak(spriteId, isMale) {
        // Male equipment base IDs
        const DEF_SPRID_UNDIES_M = 1400;
        const DEF_SPRID_HAIR_M = 1600;
        const DEF_SPRID_BODYARMOR_M = 3200;
        const DEF_SPRID_BERK_M = 2000;
        const DEF_SPRID_LEGG_M = 2200;
        const DEF_SPRID_BOOT_M = 2400;
        const DEF_SPRID_WEAPON_M = 3000;
        const DEF_SPRID_SHIELD_M = 6500;
        const DEF_SPRID_MANTLE_M = 9600;
        const DEF_SPRID_HEAD_M = 9200;
        
        // Female equipment base IDs
        const DEF_SPRID_UNDIES_W = 11400;
        const DEF_SPRID_HAIR_W = 11600;
        const DEF_SPRID_BODYARMOR_W = 13200;
        const DEF_SPRID_BERK_W = 12000;
        const DEF_SPRID_LEGG_W = 12200;
        const DEF_SPRID_BOOT_W = 12400;
        const DEF_SPRID_WEAPON_W = 13000;
        const DEF_SPRID_SHIELD_W = 16500;
        const DEF_SPRID_MANTLE_W = 19600;
        const DEF_SPRID_HEAD_W = 19200;
        
        const prefix = isMale ? 'M' : 'W';
        
        // Determine equipment type and PAK file
        let pakName = null;
        let pakIndex = 0;
        
        if (isMale) {
            // Male equipment
            if (spriteId >= DEF_SPRID_UNDIES_M && spriteId < DEF_SPRID_HAIR_M) {
                // Mpt.pak: 96 sprites = 12 poses × 8 directions
                // PAK structure: index = (pose * 8) + direction
                // Sprite ID structure: base + (type * 15) + pose
                pakName = 'Mpt.pak';
                const offset = spriteId - DEF_SPRID_UNDIES_M;
                const type = Math.floor(offset / 15);
                const pose = offset % 15;
                // Load starting index for this pose (all 8 directions follow)
                pakIndex = pose * 8;
            } else if (spriteId >= DEF_SPRID_HAIR_M && spriteId < DEF_SPRID_BERK_M) {
                // Mhr.pak: 96 sprites = 8 hair types × 12 poses
                // Each sprite contains frames for all 8 directions (multi-frame animation)
                // C++ line 3440: m_pSprite[BASE + i + 15*type] = CSprite(file, i + 12*type)
                pakName = 'Mhr.pak';
                const offset = spriteId - DEF_SPRID_HAIR_M;
                const type = Math.floor(offset / 15);  // Hair type (0-7)
                const pose = offset % 15;              // Pose (0-11)
                pakIndex = pose + 12 * type;           // PAK uses 12 spacing, sprite IDs use 15 spacing
            } else if (spriteId >= DEF_SPRID_BERK_M && spriteId < DEF_SPRID_LEGG_M) {
                // Arms - individual PAK files
                const offset = spriteId - DEF_SPRID_BERK_M;
                const type = Math.floor(offset / 15);
                const pose = offset % 15;
                pakName = this.equipmentPakNames.getPakName('arms', type, true);
                pakIndex = pose;
            } else if (spriteId >= DEF_SPRID_LEGG_M && spriteId < DEF_SPRID_BOOT_M) {
                // Pants - individual PAK files
                const offset = spriteId - DEF_SPRID_LEGG_M;
                const type = Math.floor(offset / 15);
                const pose = offset % 15;
                pakName = this.equipmentPakNames.getPakName('pants', type, true);
                pakIndex = pose;
            } else if (spriteId >= DEF_SPRID_BOOT_M && spriteId < DEF_SPRID_WEAPON_M) {
                // Boots - individual PAK files
                const offset = spriteId - DEF_SPRID_BOOT_M;
                const type = Math.floor(offset / 15);
                const pose = offset % 15;
                pakName = this.equipmentPakNames.getPakName('boots', type, true);
                pakIndex = pose;
            } else if (spriteId >= DEF_SPRID_WEAPON_M && spriteId < DEF_SPRID_WEAPON_M + 64*44) {
                // Weapons - C++ loads 43+ weapon types × 64 sprites each
                // Range: 3000 - ~5752 (not 3000-3200!)
                pakName = 'Msw.pak';
                const offset = spriteId - DEF_SPRID_WEAPON_M;
                const type = Math.floor(offset / 64);
                const frameInType = offset % 64;
                pakIndex = frameInType + 56 * type; // 56 frames per weapon type in PAK
            } else if (spriteId >= DEF_SPRID_BODYARMOR_M && spriteId < DEF_SPRID_BODYARMOR_M + 15*15) {
                // Body armor - individual PAK files
                const offset = spriteId - DEF_SPRID_BODYARMOR_M;
                const type = Math.floor(offset / 15);
                const pose = offset % 15;
                pakName = this.equipmentPakNames.getPakName('armor', type, true);
                pakIndex = pose;
            } else if (spriteId >= DEF_SPRID_SHIELD_M && spriteId < DEF_SPRID_SHIELD_M + 8*15) {
                // Shields - Msh.pak (shared)
                // C++ line 3565: loads ~10 shield types × 8 = 80 sprites
                pakName = 'Msh.pak';
                const offset = spriteId - DEF_SPRID_SHIELD_M;
                const type = Math.floor(offset / 8);
                const frameInType = offset % 8;
                pakIndex = frameInType + 7 * type; // 7 frames per shield type in PAK
            } else if (spriteId >= DEF_SPRID_HEAD_M && spriteId < DEF_SPRID_HEAD_M + 15*15) {
                // Helms - individual PAK files
                const offset = spriteId - DEF_SPRID_HEAD_M;
                const type = Math.floor(offset / 15);
                const pose = offset % 15;
                pakName = this.equipmentPakNames.getPakName('helm', type, true);
                pakIndex = pose;
            } else if (spriteId >= DEF_SPRID_MANTLE_M && spriteId < DEF_SPRID_MANTLE_M + 15*10) {
                // Mantles - individual PAK files
                const offset = spriteId - DEF_SPRID_MANTLE_M;
                const type = Math.floor(offset / 15);
                const pose = offset % 15;
                pakName = this.equipmentPakNames.getPakName('mantle', type, true);
                pakIndex = pose;
            }
        } else {
            // Female equipment
            if (spriteId >= DEF_SPRID_UNDIES_W && spriteId < DEF_SPRID_HAIR_W) {
                // Wpt.pak: 96 sprites = 12 poses × 8 directions
                // PAK structure: index = (pose * 8) + direction
                // Sprite ID structure: base + (type * 15) + pose
                pakName = 'Wpt.pak';
                const offset = spriteId - DEF_SPRID_UNDIES_W;
                const type = Math.floor(offset / 15);
                const pose = offset % 15;
                // Load starting index for this pose (all 8 directions follow)
                pakIndex = pose * 8;
            } else if (spriteId >= DEF_SPRID_HAIR_W && spriteId < DEF_SPRID_BERK_W) {
                // Whr.pak: 96 sprites = 8 hair types × 12 poses
                // Each sprite contains frames for all 8 directions (multi-frame animation)
                pakName = 'Whr.pak';
                const offset = spriteId - DEF_SPRID_HAIR_W;
                const type = Math.floor(offset / 15);  // Hair type (0-7)
                const pose = offset % 15;              // Pose (0-11)
                pakIndex = pose + 12 * type;           // PAK uses 12 spacing, sprite IDs use 15 spacing
            } else if (spriteId >= DEF_SPRID_BERK_W && spriteId < DEF_SPRID_LEGG_W) {
                // Arms - individual PAK files
                const offset = spriteId - DEF_SPRID_BERK_W;
                const type = Math.floor(offset / 15);
                const pose = offset % 15;
                pakName = this.equipmentPakNames.getPakName('arms', type, false);
                pakIndex = pose;
            } else if (spriteId >= DEF_SPRID_LEGG_W && spriteId < DEF_SPRID_BOOT_W) {
                // Pants - individual PAK files
                const offset = spriteId - DEF_SPRID_LEGG_W;
                const type = Math.floor(offset / 15);
                const pose = offset % 15;
                pakName = this.equipmentPakNames.getPakName('pants', type, false);
                pakIndex = pose;
            } else if (spriteId >= DEF_SPRID_BOOT_W && spriteId < DEF_SPRID_WEAPON_W) {
                // Boots - individual PAK files
                const offset = spriteId - DEF_SPRID_BOOT_W;
                const type = Math.floor(offset / 15);
                const pose = offset % 15;
                pakName = this.equipmentPakNames.getPakName('boots', type, false);
                pakIndex = pose;
            } else if (spriteId >= DEF_SPRID_WEAPON_W && spriteId < DEF_SPRID_WEAPON_W + 64*44) {
                // Weapons - Wsw.pak (shared)
                // Range: 13000 - ~15752 (not 13000-13200!)
                pakName = 'Wsw.pak';
                const offset = spriteId - DEF_SPRID_WEAPON_W;
                const type = Math.floor(offset / 64);
                const frameInType = offset % 64;
                pakIndex = frameInType + 56 * type;
            } else if (spriteId >= DEF_SPRID_BODYARMOR_W && spriteId < DEF_SPRID_BODYARMOR_W + 15*15) {
                // Body armor - individual PAK files
                const offset = spriteId - DEF_SPRID_BODYARMOR_W;
                const type = Math.floor(offset / 15);
                const pose = offset % 15;
                pakName = this.equipmentPakNames.getPakName('armor', type, false);
                pakIndex = pose;
            } else if (spriteId >= DEF_SPRID_SHIELD_W && spriteId < DEF_SPRID_SHIELD_W + 8*15) {
                // Shields - Wsh.pak (shared)
                pakName = 'Wsh.pak';
                const offset = spriteId - DEF_SPRID_SHIELD_W;
                const type = Math.floor(offset / 8);
                const frameInType = offset % 8;
                pakIndex = frameInType + 7 * type;
            } else if (spriteId >= DEF_SPRID_HEAD_W && spriteId < DEF_SPRID_HEAD_W + 15*15) {
                // Helms - individual PAK files
                const offset = spriteId - DEF_SPRID_HEAD_W;
                const type = Math.floor(offset / 15);
                const pose = offset % 15;
                pakName = this.equipmentPakNames.getPakName('helm', type, false);
                pakIndex = pose;
            } else if (spriteId >= DEF_SPRID_MANTLE_W && spriteId < DEF_SPRID_MANTLE_W + 15*10) {
                // Mantles - individual PAK files
                const offset = spriteId - DEF_SPRID_MANTLE_W;
                const type = Math.floor(offset / 15);
                const pose = offset % 15;
                pakName = this.equipmentPakNames.getPakName('mantle', type, false);
                pakIndex = pose;
            }
        }
        
        return pakName ? { pakName, pakIndex } : null;
    }
    
    /**
     * Load multi-directional equipment (hair, underwear) - loads all 8 directions
     * Returns array of 8 sprites, one per direction
     */
    async loadMultiDirectionalEquipment(spriteId, isMale) {
        if (spriteId === -1) return null;
        
        // Check cache first (cache the array of sprites)
        const cacheKey = `multi_${spriteId}`;
        if (this.spriteCache.has(cacheKey)) {
            return this.spriteCache.get(cacheKey);
        }
        
        // Map sprite ID to PAK file
        const pakInfo = this.mapEquipmentSpriteToPak(spriteId, isMale);
        if (!pakInfo) {
            console.warn(`No PAK mapping for equipment sprite ID ${spriteId}`);
            return null;
        }
        
        try {
            const pakFileName = pakInfo.pakName.endsWith('.pak') ? pakInfo.pakName : `${pakInfo.pakName}.pak`;
            const pakPath = `resources/SPRITES/${pakFileName}`;
            const pak = await this.pakLoader.loadPakFile(pakPath);
            
            // Load all 8 directions
            const sprites = new Array(8).fill(null);
            console.log(`🎨 Loading multi-directional equipment: ${pakInfo.pakName}, sprite ID ${spriteId}, starting PAK index ${pakInfo.pakIndex}`);
            
            for (let dir = 0; dir < 8; dir++) {
                const pakIndex = pakInfo.pakIndex + dir;  // pakIndex is (pose * 8), add direction
                
                if (pakIndex >= pak.directory.length ||
                    !pak.directory[pakIndex] ||
                    pak.directory[pakIndex].blockStart === 0) {
                    console.warn(`Invalid PAK entry for sprite ID ${spriteId} dir ${dir} at index ${pakIndex} in ${pakInfo.pakName}`);
                    continue;
                }
                
                const imageData = await pak.loadImage(pakIndex);
                sprites[dir] = new Sprite(imageData, pakInfo.pakName);
            }
            
            console.log(`✅ Loaded ${sprites.filter(s => s !== null).length}/8 directions for sprite ID ${spriteId}`);
            
            // Cache the array
            this.spriteCache.set(cacheKey, sprites);
            return sprites;
            
        } catch (error) {
            console.error(`Failed to load multi-directional equipment sprite ${spriteId}:`, error.message);
            return null;
        }
    }
    
    /**
     * Load a single equipment sprite by sprite ID
     */
    async loadEquipmentSprite(spriteId, isMale) {
        if (spriteId === -1) return null;
        
        // Check cache first
        if (this.spriteCache.has(spriteId)) {
            return this.spriteCache.get(spriteId);
        }
        
        // Map sprite ID to PAK file
        const pakInfo = this.mapEquipmentSpriteToPak(spriteId, isMale);
        if (!pakInfo) {
            console.warn(`No PAK mapping for equipment sprite ID ${spriteId}`);
            return null;
        }
        
        try {
            // Add .pak extension if not already present
            const pakFileName = pakInfo.pakName.endsWith('.pak') ? pakInfo.pakName : `${pakInfo.pakName}.pak`;
            const pakPath = `resources/SPRITES/${pakFileName}`;
            const pak = await this.pakLoader.loadPakFile(pakPath);
            
            if (pakInfo.pakIndex >= pak.directory.length ||
                !pak.directory[pakInfo.pakIndex] ||
                pak.directory[pakInfo.pakIndex].blockStart === 0) {
                console.warn(`Invalid PAK entry for sprite ID ${spriteId} at index ${pakInfo.pakIndex} in ${pakInfo.pakName}`);
                return null;
            }
            
            const imageData = await pak.loadImage(pakInfo.pakIndex);
            const sprite = new Sprite(imageData, pakInfo.pakName);
            
            // Cache it
            this.spriteCache.set(spriteId, sprite);
            return sprite;
            
        } catch (error) {
            console.error(`Failed to load equipment sprite ${spriteId}:`, error.message);
            return null;
        }
    }
    
    /**
     * Render complete character - DELEGATES to specific animation renderers
     * Based on C++ DrawObjects function (lines 2126-2658)
     */
    async render(ctx, x, y, character, options = {}) {
        const { scale = 1.0 } = options;
        
        // Get current body sprite
        const bodySprite = character.getCurrentBodySprite();
        if (!bodySprite) {
            console.warn(`No body sprite for direction ${character.direction}`);
            return false;
        }
        
        // Delegate to specific animation renderer based on mode
        // Each matches its corresponding C++ DrawObject_On* function EXACTLY
        switch(character.mode) {
            case 'idle':
                return await this.renderIdle(ctx, x, y, character, bodySprite, scale);
            case 'relaxed':
                return await this.renderRelaxed(ctx, x, y, character, bodySprite, scale);
            case 'attacking':
                return await this.renderAttackMove(ctx, x, y, character, bodySprite, scale);
            case 'damaged':
                return await this.renderDamage(ctx, x, y, character, bodySprite, scale);
            case 'walking':
                return await this.renderWalk(ctx, x, y, character, bodySprite, scale);
            case 'running':
                return await this.renderRun(ctx, x, y, character, bodySprite, scale);
            case 'casting':
                return await this.renderMagic(ctx, x, y, character, bodySprite, scale);
            case 'getitem':
                return await this.renderGetItem(ctx, x, y, character, bodySprite, scale);
            case 'dying':
                return await this.renderDying(ctx, x, y, character, bodySprite, scale);
            case 'dead':
                return await this.renderDead(ctx, x, y, character, bodySprite, scale);
            default:
                return await this.renderIdle(ctx, x, y, character, bodySprite, scale);
        }
    }
    
    /**
     * Render IDLE animation - C++ DrawObject_OnStop (lines 8573-8888)
     * Equipment frame formula: (_tmp_cDir-1) * 8 + _tmp_cFrame (C++ line 8815)
     */
    async renderIdle(ctx, x, y, character, bodySprite, scale) {
        const _tmp_cFrame = character.getAnimationFrame();
        const _tmp_cDir = character.direction + 1; // Convert 0-7 to 1-8 (C++ format)
        const ownerType = character.getOwnerType();
        const isMale = (ownerType >= 1 && ownerType <= 3);
        
        // Equipment frame calculation for IDLE (C++ line 8815):
        // (_tmp_cDir-1) * 8 + _tmp_cFrame
        const equipFrame = (_tmp_cDir - 1) * 8 + _tmp_cFrame;
        
        // Calculate equipment indices for IDLE pose
        const appr1 = character.appr1;
        const appr2 = character.appr2;
        const appr3 = character.appr3;
        const appr4 = character.appr4;
        
        // Calculate equipment sprite IDs using EXACT C++ logic
        const indices = this.equipmentSystem.calculateEquipmentIndices(
            appr1, appr2, appr3, appr4, ownerType, _tmp_cDir,
            character.currentPose,  // Body pose (5/6/7)
            4,  // Weapon offset for IDLE (C++ line 8601)
            4   // Shield offset for IDLE (C++ line 8604)
        );
        
        const colors = this.equipmentSystem.decodeApprColor(character.apprColor);
        
        // Render using C++ DrawObject_OnStop order (lines 8804-8888)
        return await this.renderEquipmentLayers(ctx, x, y, bodySprite, _tmp_cFrame, _tmp_cDir, equipFrame, indices, colors, isMale, scale);
    }
    
    /**
     * Render MAGIC/CASTING animation - C++ DrawObject_OnMagic (lines 9736-9986)
     * Equipment frame formula: (_tmp_cDir-1) * 16 + _tmp_cFrame (C++ line 9915)
     */
    async renderMagic(ctx, x, y, character, bodySprite, scale) {
        const _tmp_cFrame = character.getAnimationFrame();
        const _tmp_cDir = character.direction + 1;
        const ownerType = character.getOwnerType();
        const isMale = (ownerType >= 1 && ownerType <= 3);
        
        // Equipment frame calculation for MAGIC (C++ line 9915):
        // (_tmp_cDir-1) * 16 + _tmp_cFrame ← 16 FRAMES PER DIRECTION!
        const equipFrame = (_tmp_cDir - 1) * 16 + _tmp_cFrame;
        
        const appr1 = character.appr1;
        const appr2 = character.appr2;
        const appr3 = character.appr3;
        const appr4 = character.appr4;
        
        // Calculate equipment indices - NO WEAPON/SHIELD for magic!
        const indices = this.equipmentSystem.calculateEquipmentIndices(
            appr1, appr2, appr3, appr4, ownerType, _tmp_cDir,
            8,  // Body pose for MAGIC (C++ line 9783)
            -1, // NO weapon during magic
            -1  // NO shield during magic
        );
        
        const colors = this.equipmentSystem.decodeApprColor(character.apprColor);
        
        // Render using C++ DrawObject_OnMagic order
        return await this.renderEquipmentLayers(ctx, x, y, bodySprite, _tmp_cFrame, _tmp_cDir, equipFrame, indices, colors, isMale, scale);
    }
    
    /**
     * Render GET ITEM animation - C++ DrawObject_OnGetItem (lines 9988-10255)
     * Equipment frame formula: (_tmp_cDir-1) * 4 + _tmp_cFrame (C++ line 10144)
     */
    async renderGetItem(ctx, x, y, character, bodySprite, scale) {
        const _tmp_cFrame = character.getAnimationFrame();
        const _tmp_cDir = character.direction + 1;
        const ownerType = character.getOwnerType();
        const isMale = (ownerType >= 1 && ownerType <= 3);
        
        // Equipment frame calculation for GET ITEM (C++ line 10144):
        // (_tmp_cDir-1) * 4 + _tmp_cFrame ← 4 FRAMES PER DIRECTION!
        const equipFrame = (_tmp_cDir - 1) * 4 + _tmp_cFrame;
        
        const appr1 = character.appr1;
        const appr2 = character.appr2;
        const appr3 = character.appr3;
        const appr4 = character.appr4;
        
        // Calculate equipment indices - NO WEAPON/SHIELD
        const indices = this.equipmentSystem.calculateEquipmentIndices(
            appr1, appr2, appr3, appr4, ownerType, _tmp_cDir,
            9,  // Body pose for GET ITEM (C++ line 10033)
            -1, // NO weapon
            -1  // NO shield
        );
        
        const colors = this.equipmentSystem.decodeApprColor(character.apprColor);
        
        // Render
        return await this.renderEquipmentLayers(ctx, x, y, bodySprite, _tmp_cFrame, _tmp_cDir, equipFrame, indices, colors, isMale, scale);
    }
    
    /**
     * Render WALK, RUN, ATTACK, DYING, DEAD - TODO: Implement these separately
     */
    async renderWalk(ctx, x, y, character, bodySprite, scale) {
        // TODO: Implement exact C++ DrawObject_OnMove logic
        return await this.renderGeneric(ctx, x, y, character, bodySprite, scale, 8, 3, 3);
    }
    
    async renderRun(ctx, x, y, character, bodySprite, scale) {
        // TODO: Implement exact C++ DrawObject_OnRun logic
        return await this.renderGeneric(ctx, x, y, character, bodySprite, scale, 8, 6, 6);
    }
    
    /**
     * Render RELAXED/TRUE IDLE animation - Character completely at rest (Pose 0)
     * Equipment frame formula: (_tmp_cDir-1) * 8 + _tmp_cFrame
     */
    async renderRelaxed(ctx, x, y, character, bodySprite, scale) {
        const _tmp_cFrame = character.getAnimationFrame();
        const _tmp_cDir = character.direction + 1;
        const ownerType = character.getOwnerType();
        const isMale = (ownerType >= 1 && ownerType <= 3);
        
        const equipFrame = (_tmp_cDir - 1) * 8 + _tmp_cFrame;
        
        // Relaxed idle uses pose 0, no weapon shown
        const indices = this.equipmentSystem.calculateEquipmentIndices(
            character.appr1, character.appr2, character.appr3, character.appr4,
            ownerType, _tmp_cDir, 0, -1, -1  // Pose 0, no weapon/shield
        );
        
        const colors = this.equipmentSystem.decodeApprColor(character.apprColor);
        
        return await this.renderEquipmentLayers(ctx, x, y, bodySprite, _tmp_cFrame, _tmp_cDir, equipFrame, indices, colors, isMale, scale);
    }
    
    /**
     * Render ATTACK animation - C++ DrawObject_OnAttackMove (lines 13122-13228)
     * REAL ATTACK uses walking poses: pose 2 (no weapon) or pose 3 (with weapon)
     * Equipment frame formula: (_tmp_cDir-1) * 8 + _tmp_cFrame
     */
    async renderAttackMove(ctx, x, y, character, bodySprite, scale) {
        const _tmp_cFrame = character.getAnimationFrame();
        const _tmp_cDir = character.direction + 1;
        const ownerType = character.getOwnerType();
        const isMale = (ownerType >= 1 && ownerType <= 3);
        
        const equipFrame = (_tmp_cDir - 1) * 8 + _tmp_cFrame;
        
        const hasWeapon = (character.appr2 & 0xF000) !== 0;
        const weaponOffset = hasWeapon ? 3 : 2;  // C++ line 13148/13178
        const shieldOffset = hasWeapon ? 3 : 2;  // C++ line 13151/13181
        
        const indices = this.equipmentSystem.calculateEquipmentIndices(
            character.appr1, character.appr2, character.appr3, character.appr4,
            ownerType, _tmp_cDir, character.currentPose, weaponOffset, shieldOffset
        );
        
        const colors = this.equipmentSystem.decodeApprColor(character.apprColor);
        
        return await this.renderEquipmentLayers(ctx, x, y, bodySprite, _tmp_cFrame, _tmp_cDir, equipFrame, indices, colors, isMale, scale);
    }
    
    /**
     * Render DAMAGE animation - C++ DrawObject_OnDamage (lines 10232-10626)
     * "Being hit" animation with TWO phases:
     * - Frames 0-3: Pose 0 (no weapon) or Pose 1 (with weapon)
     * - Frames 4-7: Pose 10, cFrame adjusted to cFrame-4
     * Equipment frame formula: (_tmp_cDir-1) * 4 + cFrame (C++ line 10547)
     */
    /**
     * C++ DrawObject_OnDamage (lines 10232-10826)
     * EXACT implementation matching C++ logic
     */
    async renderDamage(ctx, x, y, character, bodySprite, scale) {
        const _tmp_cFrame = character.getAnimationFrame(); // 0-7
        const _tmp_cDir = character.direction + 1;  // Convert to 1-8
        const ownerType = character.getOwnerType();
        const isMale = (ownerType >= 1 && ownerType <= 3);
        
        // C++ line 10276
        let cFrame = _tmp_cFrame;
        
        // C++ lines 10281-10346: Calculate indices based on frame
        let iAdd;
        if (cFrame < 4) {
            // Phase 1: C++ lines 10282-10313
            if ((character.appr2 & 0xF000) !== 0) {
                iAdd = 1;  // Has weapon
            } else {
                iAdd = 0;  // No weapon
            }
        } else {
            // Phase 2: C++ lines 10315-10346
            cFrame -= 4;  // C++ line 10315
            iAdd = 10;    // C++ line 10317, 10318
        }
        
        // Load body sprite for the correct pose
        const bodyPose = iAdd;
        let damageBodySprite = bodySprite;
        if (!character.bodySprites[bodyPose] || !character.bodySprites[bodyPose][character.direction]) {
            await this.loadBodySpritesForPose(character, bodyPose);
            damageBodySprite = character.bodySprites[bodyPose]?.[character.direction];
            if (!damageBodySprite) return false;
        } else {
            damageBodySprite = character.bodySprites[bodyPose][character.direction];
        }
        
        // Calculate equipment sprite IDs using iAdd (pose)
        // C++ lines 10285-10286 (phase 1) or 10317-10318 (phase 2)
        const baseUndies = isMale ? this.equipmentSystem.DEF_SPRID_UNDIES_M : this.equipmentSystem.DEF_SPRID_UNDIES_W;
        const baseHair = isMale ? this.equipmentSystem.DEF_SPRID_HAIR_M : this.equipmentSystem.DEF_SPRID_HAIR_W;
        
        const iUndiesIndex = baseUndies + (character.appr1 & 0x000F) * 15 + iAdd;
        const iHairIndex = baseHair + ((character.appr1 & 0x0F00) >> 8) * 15 + iAdd;
        const hairColor = (character.appr1 & 0x00F0) >> 4;
        
        // Render in C++ order (lines 10544-10556):
        // 1. Body - C++ line 10544
        await this.renderBody(ctx, x, y, damageBodySprite, cFrame, scale);
        
        // 2. Underwear - C++ line 10551
        await this.renderUnderwear(ctx, x, y, iUndiesIndex, _tmp_cDir, cFrame, isMale, scale);
        
        // 3. Hair - C++ line 10555
        await this.renderHairDamage(ctx, x, y, iHairIndex, iAdd, _tmp_cDir, cFrame, hairColor, isMale, scale);
        
        return true;
    }
    
    async renderDying(ctx, x, y, character, bodySprite, scale) {
        // TODO: Implement exact C++ DrawObject_OnDying logic
        return await this.renderGeneric(ctx, x, y, character, bodySprite, scale, 8, -1, -1);
    }
    
    async renderDead(ctx, x, y, character, bodySprite, scale) {
        // TODO: Implement exact C++ DrawObject_OnDead logic
        return await this.renderGeneric(ctx, x, y, character, bodySprite, scale, 8, -1, -1);
    }
    
    /**
     * Generic renderer (temporary fallback)
     */
    async renderGeneric(ctx, x, y, character, bodySprite, scale, framesPerDir, weaponOffset, shieldOffset) {
        const _tmp_cFrame = character.getAnimationFrame();
        const _tmp_cDir = character.direction + 1;
        const ownerType = character.getOwnerType();
        const isMale = (ownerType >= 1 && ownerType <= 3);
        
        const equipFrame = (_tmp_cDir - 1) * framesPerDir + _tmp_cFrame;
        
        const indices = this.equipmentSystem.calculateEquipmentIndices(
            character.appr1, character.appr2, character.appr3, character.appr4,
            ownerType, _tmp_cDir, character.currentPose, weaponOffset, shieldOffset
        );
        
        const colors = this.equipmentSystem.decodeApprColor(character.apprColor);
        
        return await this.renderEquipmentLayers(ctx, x, y, bodySprite, _tmp_cFrame, _tmp_cDir, equipFrame, indices, colors, isMale, scale);
    }
    
    /**
     * OLD STUB - For animations not yet refactored
     * Just renders body + hair for now
     */
    async renderEquipmentLayers(ctx, x, y, bodySprite, _tmp_cFrame, _tmp_cDir, equipFrame, indices, colors, isMale, scale) {
        // Body
        bodySprite.draw(ctx, x, y, _tmp_cFrame, { r: 0, g: 0, b: 0 }, scale);
        
        // Hair (if available)
        if (indices.iHairIndex !== -1) {
            const hairSprite = await this.loadEquipmentSprite(indices.iHairIndex, isMale);
            if (hairSprite) {
                const hairTint = this.colorMapper.getHairColorOffset(colors.hairColor);
                hairSprite.draw(ctx, x, y, equipFrame, hairTint, scale);
            }
        }
        
        return true;
    }
    
    /**
     * Render BODY sprite
     * Body uses _tmp_cFrame directly (already adjusted per animation)
     */
    async renderBody(ctx, x, y, bodySprite, _tmp_cFrame, scale) {
        // C++ line 8804: m_pSprite[iBodyIndex]->PutSpriteFast(sX, sY, _tmp_cDir * 8 + _tmp_cFrame, dwTime);
        bodySprite.draw(ctx, x, y, _tmp_cFrame, { r: 0, g: 0, b: 0 }, scale);
        return true;
    }
    
    /**
     * Render HAIR sprite - DAMAGE animation specific
     * C++ line 10555: m_pSprite[iHairIndex]->PutSpriteRGB(sX, sY, (_tmp_cDir-1) * 4 + cFrame, ...)
     * BUT: Idle poses (0/1) have 8 frames/dir, Damaged pose (10) has 4 frames/dir!
     */
    async renderHairDamage(ctx, x, y, iHairIndex, iAdd, _tmp_cDir, cFrame, hairColor, isMale, scale) {
        if (iHairIndex === -1) return;
        
        const hairSprite = await this.loadEquipmentSprite(iHairIndex, isMale);
        if (!hairSprite) return;
        
        const hairTint = this.colorMapper.getHairColorOffset(hairColor);
        
        // Hair sprites have different frames per direction based on pose:
        // - 32 frames = 8 dir × 4 frames/dir (damaged pose)
        // - 64 frames = 8 dir × 8 frames/dir (idle poses)
        // - 128 frames = 8 dir × 16 frames/dir (casting pose)
        let hairFrame;
        if (hairSprite.totalFrames === 32) {
            // 4 frames per direction
            hairFrame = (_tmp_cDir - 1) * 4 + cFrame;
        } else if (hairSprite.totalFrames === 64) {
            // 8 frames per direction
            hairFrame = (_tmp_cDir - 1) * 8 + cFrame;
        } else if (hairSprite.totalFrames === 128) {
            // 16 frames per direction (casting)
            hairFrame = (_tmp_cDir - 1) * 16 + cFrame;
        } else {
            console.error(`Unknown hair sprite frame count: ${hairSprite.totalFrames}`);
            hairFrame = 0;
        }
        
        hairSprite.draw(ctx, x, y, hairFrame, hairTint, scale);
    }
    
    /**
     * Render UNDERWEAR sprite
     * C++ line 10551: m_pSprite[iUndiesIndex]->PutSpriteFast(sX, sY, (_tmp_cDir-1) * 4 + cFrame, dwTime);
     * Underwear has DIFFERENT PAK structure than hair!
     */
    async renderUnderwear(ctx, x, y, iUndiesIndex, _tmp_cDir, cFrame, isMale, scale) {
        if (iUndiesIndex === -1) return;
        
        // HIDDEN FOR NOW - will implement later with correct PAK structure
        return;
    }
    
    /* ========== OLD EQUIPMENT CODE - TO BE REMOVED ========== */
    
    // (Old equipment rendering code commented out)
    renderOldEquipment_DISABLED() {
        /* OLD EQUIPMENT CODE:
        // 2. MANTLE (if draw order == 0) (C++ line 8809)
        if (indices.iMantleIndex !== -1 && this.mantleDrawOrder[cDir] === 0) {
            const mantleSprite = await this.loadEquipmentSprite(indices.iMantleIndex, isMale);
            if (mantleSprite && equipFrame < mantleSprite.totalFrames) {
                const tint = colors.mantleColor !== 0 ?
                    this.colorMapper.getArmorColorOffset(colors.mantleColor) : null;
                mantleSprite.draw(ctx, x, y, equipFrame, { scale, tint });
            }
        }
        
        // 3. UNDERWEAR (C++ line 8815)
        if (indices.iUndiesIndex !== -1) {
            const undiesSprite = await this.loadEquipmentSprite(indices.iUndiesIndex, isMale);
            if (undiesSprite && equipFrame < undiesSprite.totalFrames) {
                undiesSprite.draw(ctx, x, y, equipFrame, { scale });
            }
        }
        
        // 4. HAIR (if no helm) (C++ line 8817)
        if (indices.iHairIndex !== -1 && indices.iHelmIndex === -1) {
            const hairSprite = await this.loadEquipmentSprite(indices.iHairIndex, isMale);
            if (hairSprite && equipFrame < hairSprite.totalFrames) {
                const hairColor = (character.appr1 & 0x00F0) >> 4;
                const tint = this.colorMapper.getHairColorOffset(hairColor);
                hairSprite.draw(ctx, x, y, equipFrame, { scale, tint });
            }
        }
        
        // 5. BOOTS (if skirt draw == 1) (C++ line 8822)
        const iSkirtDraw = indices.iSkirtDraw || 0;
        if (indices.iBootsIndex !== -1 && iSkirtDraw === 1) {
            const bootsSprite = await this.loadEquipmentSprite(indices.iBootsIndex, isMale);
            if (bootsSprite && equipFrame < bootsSprite.totalFrames) {
                const tint = colors.bootsColor !== 0 ?
                    this.colorMapper.getArmorColorOffset(colors.bootsColor) : null;
                bootsSprite.draw(ctx, x, y, equipFrame, { scale, tint });
            }
        }
        
        // 6. PANTS (C++ line 8828)
        if (indices.iPantsIndex !== -1) {
            const pantsSprite = await this.loadEquipmentSprite(indices.iPantsIndex, isMale);
            if (pantsSprite && equipFrame < pantsSprite.totalFrames) {
                const tint = colors.pantsColor !== 0 ?
                    this.colorMapper.getArmorColorOffset(colors.pantsColor) : null;
                pantsSprite.draw(ctx, x, y, equipFrame, { scale, tint });
            }
        }
        
        // 7. ARM ARMOR (C++ line 8834)
        if (indices.iArmArmorIndex !== -1) {
            const armsSprite = await this.loadEquipmentSprite(indices.iArmArmorIndex, isMale);
            if (armsSprite && equipFrame < armsSprite.totalFrames) {
                const tint = colors.armColor !== 0 ?
                    this.colorMapper.getArmorColorOffset(colors.armColor) : null;
                armsSprite.draw(ctx, x, y, equipFrame, { scale, tint });
            }
        }
        
        // 8. BOOTS (if skirt draw == 0) (C++ line 8840)
        if (indices.iBootsIndex !== -1 && iSkirtDraw === 0) {
            const bootsSprite = await this.loadEquipmentSprite(indices.iBootsIndex, isMale);
            if (bootsSprite && equipFrame < bootsSprite.totalFrames) {
                const tint = colors.bootsColor !== 0 ?
                    this.colorMapper.getArmorColorOffset(colors.bootsColor) : null;
                bootsSprite.draw(ctx, x, y, equipFrame, { scale, tint });
            }
        }
        
        // 9. BODY ARMOR (C++ line 8846)
        if (indices.iBodyArmorIndex !== -1) {
            const armorSprite = await this.loadEquipmentSprite(indices.iBodyArmorIndex, isMale);
            if (armorSprite && equipFrame < armorSprite.totalFrames) {
                const tint = colors.armorColor !== 0 ?
                    this.colorMapper.getArmorColorOffset(colors.armorColor) : null;
                armorSprite.draw(ctx, x, y, equipFrame, { scale, tint });
            }
        }
        
        // 10. HELM (C++ line 8852)
        if (indices.iHelmIndex !== -1) {
            const helmSprite = await this.loadEquipmentSprite(indices.iHelmIndex, isMale);
            if (helmSprite && equipFrame < helmSprite.totalFrames) {
                const tint = colors.helmColor !== 0 ?
                    this.colorMapper.getArmorColorOffset(colors.helmColor) : null;
                helmSprite.draw(ctx, x, y, equipFrame, { scale, tint });
            }
        }
        
        // 11. MANTLE (if draw order == 2) (C++ line 8858)
        if (indices.iMantleIndex !== -1 && this.mantleDrawOrder[cDir] === 2) {
            const mantleSprite = await this.loadEquipmentSprite(indices.iMantleIndex, isMale);
            if (mantleSprite && equipFrame < mantleSprite.totalFrames) {
                const tint = colors.mantleColor !== 0 ?
                    this.colorMapper.getArmorColorOffset(colors.mantleColor) : null;
                mantleSprite.draw(ctx, x, y, equipFrame, { scale, tint });
            }
        }
        
        // 12. SHIELD (C++ line 8867)
        if (indices.iShieldIndex !== -1) {
            const shieldSprite = await this.loadEquipmentSprite(indices.iShieldIndex, isMale);
            if (shieldSprite && equipFrame < shieldSprite.totalFrames) {
                const tint = colors.shieldColor !== 0 ?
                    this.colorMapper.getArmorColorOffset(colors.shieldColor) : null;
                shieldSprite.draw(ctx, x, y, equipFrame, { scale, tint });
            }
        }
        
        // 13. WEAPON (C++ line 8742) - Uses ONLY _tmp_cFrame!
        if (indices.iWeaponIndex !== -1) {
            const weaponSprite = await this.loadEquipmentSprite(indices.iWeaponIndex, isMale);
            if (weaponSprite && _tmp_cFrame < weaponSprite.totalFrames) {
                const tint = colors.weaponColor !== 0 ?
                    this.colorMapper.getWeaponColorOffset(colors.weaponColor) : null;
                weaponSprite.draw(ctx, x, y, _tmp_cFrame, { scale, tint });
            }
        }
        
        // 14. MANTLE (if draw order == 1) (C++ line 8884)
        if (indices.iMantleIndex !== -1 && this.mantleDrawOrder[cDir] === 1) {
            const mantleSprite = await this.loadEquipmentSprite(indices.iMantleIndex, isMale);
            if (mantleSprite && equipFrame < mantleSprite.totalFrames) {
                const tint = colors.mantleColor !== 0 ?
                    this.colorMapper.getArmorColorOffset(colors.mantleColor) : null;
                mantleSprite.draw(ctx, x, y, equipFrame, { scale, tint });
            }
        }
        
        return true;
        */ // END EQUIPMENT RENDERING DISABLED
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CharacterRenderer;
}

