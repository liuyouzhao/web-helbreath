/**
 * CharacterSynchronizer for Helbreath Web Client
 * Synchronizes state changes between Character, BodyAnimation, and BodyRenderer
 * Managed by outer system
 */

class CharacterSynchronizer {
    constructor() {
        // Bindings: characterId -> { character, animation, renderer }
        this.bindings = new Map();
    }
    
    /**
     * Bind character with animation and renderer
     * @param {Character} character
     * @param {BodyAnimation} animation - Optional, creates new if not provided
     * @param {BodyRenderer} renderer - Optional, uses shared if not provided
     * @returns {Object} - Binding object { character, animation, renderer }
     */
    bind(character, animation = null, renderer = null) {
        if (!animation) {
            animation = new BodyAnimation();
            animation.setMode(character.mode || 'idle', character.appr2 || 0);
        }
        
        // Renderer is typically shared, but can be per-character
        if (!renderer) {
            renderer = window.SHARED_CHARACTER_RENDERER || new BodyRenderer();
        }
        
        const binding = { character, animation, renderer };
        this.bindings.set(character.id, binding);
        
        return binding;
    }
    
    /**
     * Get binding for character
     * @param {Character} character
     * @returns {Object} - { character, animation, renderer }
     */
    get(character) {
        if (!this.bindings.has(character.id)) {
            return this.bind(character);
        }
        return this.bindings.get(character.id);
    }
    
    /**
     * Get animation for character
     * @param {Character} character
     * @returns {CharacterAnimation}
     */
    getAnimation(character) {
        return this.get(character).animation;
    }
    
    /**
     * Get renderer for character
     * @param {Character} character
     * @returns {CharacterRenderer}
     */
    getRenderer(character) {
        return this.get(character).renderer;
    }
    
    /**
     * Unbind character
     * @param {Character} character
     * @returns {boolean}
     */
    unbind(character) {
        return this.bindings.delete(character.id);
    }
    
    /**
     * Replace animation for character
     * @param {Character} character
     * @param {CharacterAnimation} newAnimation
     */
    replaceAnimation(character, newAnimation) {
        const binding = this.get(character);
        binding.animation = newAnimation;
    }
    
    /**
     * Replace renderer for character
     * @param {Character} character
     * @param {CharacterRenderer} newRenderer
     */
    replaceRenderer(character, newRenderer) {
        const binding = this.get(character);
        binding.renderer = newRenderer;
    }
    
    /**
     * Synchronize character state changes to animation
     * Call this when character properties change (mode, appr2, etc.)
     * @param {Character} character
     */
    syncToAnimation(character) {
        const binding = this.get(character);
        if (character.mode !== binding.animation.mode) {
            binding.animation.setMode(character.mode, character.appr2 || 0);
        }
    }
    
    /**
     * Synchronize animation state changes back to character
     * Call this after animation updates (e.g., dying -> dead transition)
     * @param {Character} character
     */
    syncFromAnimation(character) {
        const binding = this.get(character);
        if (binding.animation.mode !== character.mode) {
            character.mode = binding.animation.mode;
        }
    }
    
    /**
     * Update character and its bound animation
     * @param {Character} character
     * @param {number} deltaTime
     */
    update(character, deltaTime) {
        const binding = this.get(character);
        
        // Update animation
        binding.animation.update(deltaTime);
        
        // Sync mode changes (e.g., dying -> dead)
        this.syncFromAnimation(character);
    }
    
    /**
     * Update all bound characters
     * @param {number} deltaTime
     */
    updateAll(deltaTime) {
        for (const [id, binding] of this.bindings) {
            binding.animation.update(deltaTime);
            this.syncFromAnimation(binding.character);
        }
    }
    
    /**
     * Clear all bindings
     */
    clear() {
        this.bindings.clear();
    }
    
    /**
     * Get number of bindings
     */
    size() {
        return this.bindings.size;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CharacterSynchronizer;
}

