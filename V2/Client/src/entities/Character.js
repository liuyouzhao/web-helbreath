/**
 * Character Entity for Helbreath Web Client
 * Handles player and NPC character rendering
 * Based on C++ Game.cpp character sprite system
 */

class Character {
    constructor(id, name, type, gender, skin) {
        this.id = id;
        this.name = name;
        this.type = type;     // 'player' or 'npc'
        this.gender = gender; // 'male' or 'female'
        this.skin = skin;     // 'black', 'white', 'yellow'
        
        // Position
        this.x = 0;
        this.y = 0;
        this.direction = 4; // 0-7 (8 directions)
        
        // Guild info
        this.profile = '';
        this.location = '';
        this.guildName = 'NONE';
        this.guildGUID = -1;
        this.guildRank = -1;
        
        // Animation state
        // Actions from ActionID.h:
        // 0=STOP, 1=MOVE, 2=RUN, 3=ATTACK, 4=MAGIC, 5=GETITEM, 6=DAMAGE, 10=DYING, 101=DEAD
        this.action = 0;      // Current action ID
        this.mode = 'idle';   // 'idle', 'walking', 'running', 'attacking', 'casting', 'dying', 'dead'
        this.frame = 0;       // Current frame within animation
        this.animSpeed = 100; // ms per frame
        this.lastFrameTime = 0;
        this.maxFrames = 8;   // Frames in current animation (8 for idle, 4-8 for attack, etc.)
        
        // Sprites - based on C++ multi-sprite system
        // Body: Multiple pose sets, each with 8 direction sprites
        // C++: m_pSprite[500 + (ownerType-1)*8*15 + pose*8 + dir]
        // We store as: bodySprites[pose][direction]
        this.bodySprites = {}; // { pose: [8 direction sprites] }
        this.currentPose = 5;  // Default to peace idle
        this.equipmentSprites = null;
        this.equipmentRenderer = null;
        
        // Stats
        this.level = 1;
        this.exp = 0;
        this.hp = 100;
        this.maxHp = 100;
        this.mp = 50;
        this.maxMp = 50;
        this.sp = 50;
        this.maxSp = 50;
        
        // Attributes
        this.str = 10;
        this.int = 10;
        this.vit = 10;
        this.dex = 10;
        this.mag = 10;
        this.chr = 10;
        this.luck = 10;
        
        // Additional data
        this.mapName = '';
        this.items = [];
        
        // Appearance values (bitfields encoding equipment)
        this.appr1 = 0;
        this.appr2 = 0;
        this.appr3 = 0;
        this.appr4 = 0;
        this.apprColor = 0;
        
        // Decoded equipment (will be set by EquipmentSystem)
        this.equipment = {
            hairStyle: 1,    // Default hairstyle  
            hairColor: 0,
            underwear: 0,
            armor: 0,        // No armor
            weapon: 0,       // No weapon
            helm: 0,         // No helm
            leggings: 0,
            boots: 0,
            shield: 0,
            mantle: 0,
            arms: 0
        };
        
        // Equipment colors
        this.equipmentColors = {};
        
        // Equipment sprite indices (calculated per frame based on direction)
        this.equipmentIndices = null;
    }
    
    /**
     * Get numeric owner type for C++ compatibility
     * Based on Game.cpp owner types:
     * 1 = Black Male, 2 = White Male, 3 = Yellow Male
     * 4 = Black Female, 5 = White Female, 6 = Yellow Female
     */
    getOwnerType() {
        const skinOffset = this.skin === 'black' ? 0 : (this.skin === 'white' ? 1 : 2);
        const genderOffset = this.gender === 'male' ? 0 : 3;
        return 1 + genderOffset + skinOffset;
    }
    
    /**
     * Get the body sprite ID for a specific pose
     * Character sprites formula from Game.cpp:
     * iBodyIndex = 500 + (ownerType-1)*8*15 + (pose * 8)
     * 
     * @param {number} pose - Pose index (0-14)
     * @returns {number} - Base body sprite ID for the pose
     */
    getBodySpriteId(pose = null) {
        const BASE_ID = 500;
        const FRAMES_PER_TYPE = 15 * 8; // 120 sprites per character type
        
        let typeOffset = 0;
        
        if (this.gender === 'male') {
            if (this.skin === 'black') typeOffset = 0;       // Bm
            else if (this.skin === 'white') typeOffset = 1;  // Wm
            else if (this.skin === 'yellow') typeOffset = 2; // Ym
        } else {
            if (this.skin === 'black') typeOffset = 3;       // Bw
            else if (this.skin === 'white') typeOffset = 4;  // Ww
            else if (this.skin === 'yellow') typeOffset = 5; // Yw
        }
        
        // Use specified pose or current pose
        const iAdd = pose !== null ? pose : this.currentPose;
        
        // C++ line 8582: iBodyIndex = 500 + (ownerType-1)*8*15 + (iAdd * 8)
        const poseOffset = iAdd * 8;
        
        return BASE_ID + (FRAMES_PER_TYPE * typeOffset) + poseOffset;
    }
    
    /**
     * Get the animation frame number for current sprite
     * Based on C++ code: _tmp_cFrame is used for animation within a direction
     * Body sprites: Each direction is a SEPARATE sprite object
     * @returns {number} - Animation frame (0-7 or 0-11 depending on sprite)
     */
    getAnimationFrame() {
        // Return just the animation frame within the current direction
        // The direction is used to select WHICH sprite object to use
        return this.frame;
    }
    
    /**
     * Get body sprite for current pose and direction
     * C++ code uses: m_pSprite[iBodyIndex + (dir - 1)]
     * @returns {Sprite|null}
     */
    getCurrentBodySprite() {
        if (!this.bodySprites || !this.bodySprites[this.currentPose]) {
            console.error(`Pose ${this.currentPose} not loaded! Available poses:`, Object.keys(this.bodySprites || {}));
            return null;
        }
        if (this.direction < 0 || this.direction >= 8) {
            return null;
        }
        const dirSprites = this.bodySprites[this.currentPose];
        if (!dirSprites || !dirSprites[this.direction]) {
            console.error(`Direction ${this.direction} not loaded for pose ${this.currentPose}`);
            return null;
        }
        return dirSprites[this.direction];
    }
    
    /**
     * Update character animation
     * @param {number} deltaTime - Time since last update in ms
     */
    update(deltaTime) {
        this.lastFrameTime += deltaTime;
        
        // Advance animation frame
        if (this.lastFrameTime >= this.animSpeed) {
            // Special handling for different animation modes
            if (this.mode === 'dead') {
                // Dead animation is static (no loop)
                this.frame = 7;
            } else if (this.mode === 'dying' && this.frame >= this.maxFrames - 1) {
                // Dying animation stops at the end and transitions to dead
                this.mode = 'dead';
                this.setAnimationMode('dead');
            } else {
                // Normal animation loop: increment and wrap using modulo
                // This ensures frame stays in range [0, maxFrames-1]
                this.frame = (this.frame + 1) % this.maxFrames;
            }
            
            this.lastFrameTime = 0;
        }
    }
    
    /**
     * Set animation mode and load appropriate pose
     */
    setAnimationMode(mode) {
        this.mode = mode;
        this.frame = 0;
        
        // Determine pose based on mode and weapon
        const hasWeapon = (this.appr2 & 0xF000) !== 0;
        const weaponType = (this.appr2 & 0x0FF0) >> 4;
        const isBow = (weaponType >= 40 && weaponType <= 59);
        
        // GROUND TRUTH PAK DATA (Ym.pak, 96 total sprites):
        // 0-7: Idle peaceful (Pose 0)
        // 8-15: Idle violent/combat (Pose 1)
        // 16-23: Walk peaceful (Pose 2)
        // 24-31: Walk violent (Pose 3)
        // 32-39: Run (Pose 4)
        // 40-47: Attack peaceful (Pose 5)
        // 48-55: Attack violent (Pose 6)
        // 56-63: Bow shooting (Pose 7)
        // 64-71: Casting magic (Pose 8)
        // 72-79: Getting items (Pose 9)
        // 80-87: Being damaged (Pose 10)
        // 88-95: Dying (Pose 11)
        
        switch(mode) {
            case 'idle':
                // PAK 0-7 (peaceful) or 8-15 (violent)
                this.currentPose = hasWeapon ? 1 : 0;
                this.maxFrames = 8;
                this.animSpeed = 100;
                break;
                
            case 'attacking':
                // PAK 40-47 (peaceful), 48-55 (violent), or 56-63 (bow)
                if (!hasWeapon) this.currentPose = 5;
                else if (isBow) this.currentPose = 7;
                else this.currentPose = 6;
                this.maxFrames = 8;
                this.animSpeed = 50;
                break;
                
            case 'walking':
                // PAK 16-23 (peaceful) or 24-31 (violent)
                this.currentPose = hasWeapon ? 3 : 2;
                this.maxFrames = 8;
                this.animSpeed = 80;
                break;
                
            case 'running':
                // PAK 32-39
                this.currentPose = 4;
                this.maxFrames = 8;
                this.animSpeed = 60;
                break;
                
            case 'casting':
                // PAK 64-71
                this.currentPose = 8;
                this.maxFrames = 8;
                this.animSpeed = 70;
                break;
                
            case 'getitem':
                // PAK 72-79 (8 sprites, one per direction)
                // But animation only uses 4 frames (user confirmed)
                this.currentPose = 9;
                this.maxFrames = 4;  // Only 4 animation frames, not 8!
                this.animSpeed = 150;
                break;
                
            case 'damaged':
                // PAK 80-87
                this.currentPose = 10;
                this.maxFrames = 8;
                this.animSpeed = 70;
                break;
                
            case 'dying':
                // PAK 88-95
                this.currentPose = 11;
                this.maxFrames = 8;
                this.animSpeed = 100;
                break;
                
            case 'dead':
                // PAK 88-95, last frame (7) as static
                this.currentPose = 11;
                this.maxFrames = 8;
                this.frame = 7;
                this.animSpeed = 0;
                break;
                
            default:
                this.currentPose = 0;
                this.maxFrames = 8;
                this.animSpeed = 100;
        }
    }
    
    /**
     * Render character
     * @param {CanvasRenderingContext2D} ctx 
     * @param {number} screenX - Screen X position
     * @param {number} screenY - Screen Y position
     * @param {Object} sprites - Map of loaded sprites
     */
    async render(ctx, screenX, screenY, sprites) {
        // Get body sprite
        const bodyId = this.getBodySpriteId();
        const bodySprite = sprites.get(bodyId);
        
        if (!bodySprite) {
            // Draw placeholder
            this.drawPlaceholder(ctx, screenX, screenY);
            return;
        }
        
        // Get animation frame
        const frameNum = this.getAnimationFrame();
        
        // Draw body
        if (bodySprite.totalFrames > frameNum) {
            bodySprite.draw(ctx, screenX, screenY, frameNum);
        }
        
        // TODO: Draw equipment on top of body
        // - Weapon sprite
        // - Armor sprite
        // - Helm sprite
        
        // Draw name tag
        this.drawNameTag(ctx, screenX, screenY);
        
        // Draw HP bar if damaged
        if (this.hp < this.maxHp) {
            this.drawHPBar(ctx, screenX, screenY - 40);
        }
    }
    
    /**
     * Draw placeholder when sprite not loaded
     */
    drawPlaceholder(ctx, x, y) {
        // Draw simple colored rectangle
        ctx.fillStyle = this.type === 'player' ? '#00ff00' : '#ffaa00';
        ctx.fillRect(x - 10, y - 20, 20, 30);
        
        // Draw direction indicator
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(x, y - 10, 3, 0, Math.PI * 2);
        ctx.fill();
    }
    
    /**
     * Draw name tag above character
     */
    drawNameTag(ctx, x, y) {
        ctx.font = '12px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#000000';
        ctx.fillText(this.name, x + 1, y - 41);
        ctx.fillStyle = this.type === 'player' ? '#00ff00' : '#ffffff';
        ctx.fillText(this.name, x, y - 40);
        ctx.textAlign = 'left';
    }
    
    /**
     * Draw HP bar
     */
    drawHPBar(ctx, x, y) {
        const barWidth = 40;
        const barHeight = 4;
        const hpPercent = this.hp / this.maxHp;
        
        // Background
        ctx.fillStyle = '#000000';
        ctx.fillRect(x - barWidth / 2 - 1, y - 1, barWidth + 2, barHeight + 2);
        
        // HP bar
        ctx.fillStyle = hpPercent > 0.5 ? '#00ff00' : hpPercent > 0.25 ? '#ffaa00' : '#ff0000';
        ctx.fillRect(x - barWidth / 2, y, barWidth * hpPercent, barHeight);
        
        // Border
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.strokeRect(x - barWidth / 2, y, barWidth, barHeight);
    }
    
    /**
     * Set character position
     */
    setPosition(x, y) {
        this.x = x;
        this.y = y;
    }
    
    /**
     * Set character direction (0-7)
     */
    setDirection(dir) {
        this.direction = Math.max(0, Math.min(7, dir));
    }
    
    /**
     * Set character action/animation
     */
    setAction(action) {
        this.action = action;
        this.frame = 0;
        this.lastFrameTime = 0;
    }
}

// Character actions (from C++ game)
Character.ACTIONS = {
    STAND: 0,
    WALK: 1,
    RUN: 2,
    ATTACK: 3,
    DAMAGE: 4,
    DIE: 5,
    MAGIC: 6,
    GET_ITEM: 7
};

// Character directions (8-way)
Character.DIRECTIONS = {
    SOUTH: 0,
    SOUTH_WEST: 1,
    WEST: 2,
    NORTH_WEST: 3,
    NORTH: 4,
    NORTH_EAST: 5,
    EAST: 6,
    SOUTH_EAST: 7
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Character;
}

