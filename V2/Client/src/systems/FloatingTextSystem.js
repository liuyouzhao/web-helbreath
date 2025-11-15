/**
 * FloatingTextSystem.js
 * Manages floating text effects (damage numbers, emotes, etc.)
 * 
 * Features:
 * - Text rendering with font sprites
 * - Animation effects (color, size, direction, duration)
 * - Multiple floating texts can be active simultaneously
 */

class FloatingTextSystem {
    constructor() {
        this.activeTexts = [];
        this.textIdCounter = 0;
    }
    
    /**
     * Create a floating text
     * @param {string} text - Text to display
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {Object} options - Configuration options
     * @param {string} [options.style='style1'] - Font style ('style1', 'style2', 'style3')
     * @param {number} [options.duration=2000] - Total duration in milliseconds
     * @param {number} [options.moveDuration] - Movement duration in milliseconds (if set, text moves then stays)
     * @param {number} [options.stayDuration] - Stay duration in milliseconds (after movement, before disappearing)
     * @param {string|number} [options.color='#FFFFFF'] - Text color (hex string or 0xFFFFFF)
     * @param {number} [options.scale=1.0] - Text scale
     * @param {string} [options.direction='up'] - Movement direction ('up', 'down', 'left', 'right', 'none')
     * @param {number} [options.speed=50] - Movement speed (pixels per second)
     * @param {boolean} [options.fadeOut=false] - Whether to fade out over duration (default: false, disappears instantly)
     * @returns {number} - Text ID
     */
    createText(text, x, y, options = {}) {
        const textId = this.textIdCounter++;
        
        // Calculate durations
        const moveDuration = options.moveDuration !== undefined ? options.moveDuration : null;
        const stayDuration = options.stayDuration !== undefined ? options.stayDuration : 0;
        const totalDuration = options.duration || 2000;
        
        // If moveDuration is set, use moveDuration + stayDuration as total duration
        const finalDuration = moveDuration !== null ? moveDuration + stayDuration : totalDuration;
        
        const config = {
            id: textId,
            text: text,
            startX: x,  // Store starting position
            startY: y,
            x: x,
            y: y,
            style: options.style || 'style1',
            duration: finalDuration,
            moveDuration: moveDuration,
            stayDuration: stayDuration,
            color: options.color || '#FFFFFF',
            scale: options.scale !== undefined ? options.scale : 1.0,
            direction: options.direction || 'up',
            speed: options.speed || 50,
            fadeOut: options.fadeOut !== undefined ? options.fadeOut : false,  // Default: no fade, disappear instantly
            createdAt: performance.now(),
            age: 0,
            alpha: 1.0
        };
        
        // Get frame indices for each character
        config.frames = getTextFrames(text, config.style);
        
        this.activeTexts.push(config);
        
        return textId;
    }
    
    /**
     * Remove a floating text by ID
     * @param {number} textId - Text ID
     */
    removeText(textId) {
        const index = this.activeTexts.findIndex(t => t.id === textId);
        if (index !== -1) {
            this.activeTexts.splice(index, 1);
        }
    }
    
    /**
     * Update all floating texts
     * @param {number} deltaTime - Time elapsed since last update (ms)
     */
    update(deltaTime) {
        for (let i = this.activeTexts.length - 1; i >= 0; i--) {
            const text = this.activeTexts[i];
            text.age += deltaTime;
            
            // Check if text has expired
            if (text.age >= text.duration) {
                this.activeTexts.splice(i, 1);
                continue;
            }
            
            // Update position based on movement mode
            if (text.moveDuration !== null && text.moveDuration > 0) {
                // Mode: Move then stay
                if (text.age <= text.moveDuration) {
                    // Moving phase
                    const moveProgress = text.age / text.moveDuration;
                    const totalDistance = (text.speed * text.moveDuration) / 1000; // Total distance to move
                    
                    switch (text.direction) {
                        case 'up':
                            text.y = text.startY - (totalDistance * moveProgress);
                            break;
                        case 'down':
                            text.y = text.startY + (totalDistance * moveProgress);
                            break;
                        case 'left':
                            text.x = text.startX - (totalDistance * moveProgress);
                            break;
                        case 'right':
                            text.x = text.startX + (totalDistance * moveProgress);
                            break;
                        case 'none':
                            // No movement
                            break;
                    }
                } else {
                    // Stay phase - keep position at end of movement
                    const totalDistance = (text.speed * text.moveDuration) / 1000;
                    switch (text.direction) {
                        case 'up':
                            text.y = text.startY - totalDistance;
                            break;
                        case 'down':
                            text.y = text.startY + totalDistance;
                            break;
                        case 'left':
                            text.x = text.startX - totalDistance;
                            break;
                        case 'right':
                            text.x = text.startX + totalDistance;
                            break;
                    }
                }
            } else {
                // Mode: Continuous movement
                const distance = (text.speed * text.age) / 1000; // Convert to pixels
                
                switch (text.direction) {
                    case 'up':
                        text.y = text.startY - distance;
                        break;
                    case 'down':
                        text.y = text.startY + distance;
                        break;
                    case 'left':
                        text.x = text.startX - distance;
                        break;
                    case 'right':
                        text.x = text.startX + distance;
                        break;
                    case 'none':
                        // No movement
                        break;
                }
            }
            
            // Calculate alpha if fading
            if (text.fadeOut) {
                const progress = text.age / text.duration;
                text.alpha = 1.0 - progress;
            } else {
                text.alpha = 1.0;
            }
        }
    }
    
    /**
     * Get all active texts
     * @returns {Array} - Array of active text configurations
     */
    getActiveTexts() {
        return this.activeTexts;
    }
    
    /**
     * Clear all floating texts
     */
    clear() {
        this.activeTexts = [];
    }
    
    /**
     * Get active text count
     * @returns {number}
     */
    getActiveCount() {
        return this.activeTexts.length;
    }
}

// Create global singleton
if (typeof window !== 'undefined' && !window.FLOATING_TEXT_SYSTEM) {
    window.FLOATING_TEXT_SYSTEM = new FloatingTextSystem();
}

