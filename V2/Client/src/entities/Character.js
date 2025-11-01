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
        
        // Animation
        this.action = 0;      // Current action (0=stand, 1=walk, 2=run, 3=attack, etc.)
        this.mode = 'idle';   // 'idle', 'walking', 'attacking'
        this.frame = 0;       // Current frame within action
        this.animSpeed = 100; // ms per frame
        this.lastFrameTime = 0;
        
        // Sprites - based on C++ multi-sprite system
        // Body: 8 separate sprite objects, one per direction
        // C++ code: m_pSprite[iBodyIndex + (dir - 1)] where dir is 1-8
        this.bodySprites = new Array(8).fill(null); // [0-7] for 8 directions
        this.equipmentSprites = null; // Loaded by EquipmentRenderer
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
            armor: 0,        // No armor
            weapon: 0,       // No weapon
            helm: 0,         // No helm
            leggings: 0,
            boots: 0,
            shield: 0,
            mantle: 0,
            arms: 0
        };
    }
    
    /**
     * Get the body sprite ID based on character type
     * Character sprites formula from Game.cpp:
     * - Bm (Black Male):   500 + 15*8*0 = 500
     * - Wm (White Male):   500 + 15*8*1 = 620
     * - Ym (Yellow Male):  500 + 15*8*2 = 740
     * - Bw (Black Female): 500 + 15*8*3 = 860
     * - Ww (White Female): 500 + 15*8*4 = 980
     * - Yw (Yellow Female): 500 + 15*8*5 = 1100
     * 
     * Each character has 96 animation frames
     */
    getBodySpriteId() {
        const BASE_ID = 500;
        const FRAMES_PER_TYPE = 15 * 8; // 120 frames per character type
        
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
        
        return BASE_ID + (FRAMES_PER_TYPE * typeOffset);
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
     * Get body sprite for current direction
     * C++ code uses: m_pSprite[iBodyIndex + (dir - 1)]
     * @returns {Sprite|null}
     */
    getCurrentBodySprite() {
        if (!this.bodySprites || this.direction < 0 || this.direction >= 8) {
            return null;
        }
        return this.bodySprites[this.direction];
    }
    
    /**
     * Update character animation
     * @param {number} deltaTime - Time since last update in ms
     */
    update(deltaTime) {
        this.lastFrameTime += deltaTime;
        
        // Advance animation frame
        if (this.lastFrameTime >= this.animSpeed) {
            this.frame++;
            // Loop animation (12 frames per direction for idle/walk animation)
            const framesPerDirection = 12;
            if (this.frame >= framesPerDirection) {
                this.frame = 0;
            }
            this.lastFrameTime = 0;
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

