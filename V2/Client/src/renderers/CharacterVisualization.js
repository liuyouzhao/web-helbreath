/**
 * CharacterVisualization for Helbreath Web Client
 * Manages all visualization components for a character
 * Coordinates body animation, frame mapping, and rendering
 */

class CharacterVisualization {
    constructor() {
        // Core visualization components
        this.bodyAnimation = new BodyAnimation();
        this.bodyFrameMapper = new BodyFrameMapper();
        this.bodyRenderer = new BodyRenderer();
        
        // Equipment visualization components
        this.equipmentsAnimation = new EquipmentsAnimation();
        this.equipmentsFrameMapper = new EquipmentsFrameMapper();
        this.equipmentsRenderer = new EquipmentsRenderer();
    }
    
    /**
     * Update animation state
     * @param {number} deltaTime - Time since last update in ms
     */
    update(deltaTime) {
        this.bodyAnimation.update(deltaTime);
        this.equipmentsAnimation.update(deltaTime);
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
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {Object} character - Character object with all data
     * @param {number} scale - Rendering scale (default 1.0)
     */
    render(ctx, x, y, character, scale = 1.0) {
        // Some weapons need to be drawn BEFORE body (based on direction)
        this.equipmentsRenderer.renderWeaponFirst(ctx, x, y, character, this.equipmentsAnimation);
        
        // Render body and hair
        this.bodyRenderer.render(ctx, x, y, character, this.bodyAnimation, scale);
        
        // Render equipment (includes weapons drawn AFTER body, underwear, armor, etc.)
        this.equipmentsRenderer.render(ctx, x, y, character, this.equipmentsAnimation, scale);
        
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
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CharacterVisualization;
}

