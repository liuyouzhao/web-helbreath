// Global singleton instances
const BODY_RENDERER = new BodyRenderer();
const EQUIPMENTS_RENDERER = new EquipmentsRenderer();
const BODY_FRAME_MAPPER = new BodyFrameMapper();
const EQUIPMENTS_FRAME_MAPPER = new EquipmentsFrameMapper();

// Draw order tables (from Game.cpp)
const WEAPON_DRAW_ORDER = Object.freeze([0, 1, 0, 0, 0, 0, 0, 1, 1]);
const SHIELD_DRAW_ORDER = Object.freeze([0, 1, 0, 0, 0, 0, 0, 1, 1]);
const MANTLE_DRAW_ORDER = Object.freeze([0, 0, 0, 1, 1, 1, 0, 0]);

/**
 * CharacterVisualization for Helbreath Web Client
 * Manages all visualization components for a character
 * Coordinates body animation, frame mapping, and rendering
 */

class CharacterVisualization {
    constructor() {
        // Core visualization components (per-character)
        this.bodyAnimation = new BodyAnimation();
        this.equipmentsAnimation = new EquipmentsAnimation();
        
        // Shared renderers and mappers (global singletons)
        this.bodyFrameMapper = BODY_FRAME_MAPPER;
        this.bodyRenderer = BODY_RENDERER;
        this.equipmentsFrameMapper = EQUIPMENTS_FRAME_MAPPER;
        this.equipmentsRenderer = EQUIPMENTS_RENDERER;
        
        // Draw order tables (from Game.cpp)
        // When to draw weapon: 0=after body, 1=before body
        this.weaponDrawOrder = WEAPON_DRAW_ORDER;
        // When to draw shield: follows weapon draw order (shields drawn with weapons)
        this.shieldDrawOrder = SHIELD_DRAW_ORDER;
        // When to draw mantle: 0=middle layer, 1=on top, 2=behind everything
        this.mantleDrawOrder = MANTLE_DRAW_ORDER;
    }
    
    /**
     * Update animation state
     * @param {number} deltaTime - Time since last update in ms
     * @returns {Object} - { currentFrame: number, cycleComplete: boolean }
     */
    update(deltaTime) {
        const bodyUpdate = this.bodyAnimation.update(deltaTime);
        const equipUpdate = this.equipmentsAnimation.update(deltaTime);
        
        return {
            currentFrame: this.bodyAnimation.getCurrentFrame(),
            cycleComplete: bodyUpdate.cycleComplete && equipUpdate.cycleComplete
        };
    }
    
    /**
     * Set animation mode
     * @param {string} mode - Animation mode (idle, walking, attacking, etc.)
     * @param {number} appr2 - Appearance value for weapon detection
     */
    setMode(mode, appr2) {
        this.bodyAnimation.setMode(mode, appr2);
        this.equipmentsAnimation.setMode(mode, appr2);
    }
    
    /**
     * Render complete character
     * @param {PIXI.Container} ctx - Target container (PixiJS)
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {Object} dynamicEntry - Dynamic object data (delta)
     * @param {number} scale - Rendering scale (default 1.0)
     * @param {number} zIndex - Z-index for draw order
     */
    render(ctx, x, y, dynamicEntry, scale = 1.0, zIndex = 0) {
        const character = this._buildCharacterDescriptor(dynamicEntry);
        if (!character) {
            return false;
        }
        const pose = this.equipmentsAnimation.currentPose;
        
        // Store zIndex for passing to renderers
        this._currentZIndex = zIndex;
        
        // ========== FULL DRAW ORDER (Game.cpp lines 8741-8879) ==========
        
        const zIdx = this._currentZIndex;
        
        // 1. Mantle (if draw order == 1 - behind body)
        if (this.mantleDrawOrder[character.direction] === 1) {
            this.equipmentsRenderer.renderArmor(ctx, x, y, character, pose, 'mantle', this.equipmentsAnimation, zIdx);
        }
        // 7. Weapon (if drawOrder == 1 - BEFORE body)
        if (this.weaponDrawOrder[character.direction] === 1) {
            this.equipmentsRenderer.renderWeaponAfterImage(ctx, x, y, character, this.equipmentsAnimation, zIdx);
            this.equipmentsRenderer.renderWeapon(ctx, x, y, character, this.equipmentsAnimation, zIdx);
        }
        
        // 7.5. Shield (if drawOrder == 1 - BEFORE body, drawn after weapon)
        if (this.shieldDrawOrder[character.direction] === 1) {
            this.equipmentsRenderer.renderShield(ctx, x, y, character, this.equipmentsAnimation, zIdx);
        }
        
        // 8. Body and Hair
        this.bodyRenderer.render(ctx, x, y, character, this.bodyAnimation, scale, zIdx);

        // 2. Underwear
        this.equipmentsRenderer.renderUnderwear(ctx, x, y, character, this.equipmentsAnimation, zIdx);
        
        // 4. Leggings (pants/skirt)
        this.equipmentsRenderer.renderArmor(ctx, x, y, character, pose, 'legs', this.equipmentsAnimation, zIdx);

        // 3. Shirt / Under-Armor (Hauberks, Berks)
        this.equipmentsRenderer.renderArmor(ctx, x, y, character, pose, 'shirt', this.equipmentsAnimation, zIdx);
        
        // 5. Boots
        this.equipmentsRenderer.renderArmor(ctx, x, y, character, pose, 'boots', this.equipmentsAnimation, zIdx);
        
        // 6. Body Armor
        this.equipmentsRenderer.renderArmor(ctx, x, y, character, pose, 'body', this.equipmentsAnimation, zIdx);
        
        
        // 9. Weapon (if drawOrder == 0 - AFTER body)
        if (this.weaponDrawOrder[character.direction] === 0) {
            this.equipmentsRenderer.renderWeaponAfterImage(ctx, x, y, character, this.equipmentsAnimation, zIdx);
            this.equipmentsRenderer.renderWeapon(ctx, x, y, character, this.equipmentsAnimation, zIdx);
        }
        
        // 9.5. Shield (if drawOrder == 0 - AFTER body, drawn after weapon)
        if (this.shieldDrawOrder[character.direction] === 0) {
            this.equipmentsRenderer.renderShield(ctx, x, y, character, this.equipmentsAnimation, zIdx);
        }
        
        // 10. Helmet
        this.equipmentsRenderer.renderArmor(ctx, x, y, character, pose, 'helmet', this.equipmentsAnimation, zIdx);
        
        // 11. Mantle (if draw order == 0 - after helmet on top)
        if (this.mantleDrawOrder[character.direction] === 0) {
            this.equipmentsRenderer.renderArmor(ctx, x, y, character, pose, 'mantle', this.equipmentsAnimation, zIdx);
        }
        
        return true;
    }
    
    /**
     * Get current animation frame
     * @returns {number} - Current frame index
     */
    getCurrentFrame() {
        return this.bodyAnimation.getCurrentFrame();
    }
    
    /**
     * Get current pose
     * @returns {number} - Current pose index
     */
    getCurrentPose() {
        return this.bodyAnimation.currentPose;
    }
    
    /**
     * Reset animation to first frame
     */
    reset() {
        this.bodyAnimation.reset();
        this.equipmentsAnimation.reset();
    }

    _buildCharacterDescriptor(entry) {
        if (!entry) return null;

        const direction = Math.max(0, Math.min(
            entry.dir ?? entry.direction ?? 4,
            7
        ));

        return {
            gender: entry.gender || 'male',
            skin: entry.skin || 'white',
            direction,
            appr1: entry.appr1 ?? 0,
            appr2: entry.appr2 ?? 0,
            appr3: entry.appr3 ?? 0,
            appr4: entry.appr4 ?? 0,
            apprColor: entry.apprColor ?? 0
        };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CharacterVisualization;
}

