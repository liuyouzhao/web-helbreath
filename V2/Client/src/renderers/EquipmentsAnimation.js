/**
 * EquipmentsAnimation for Helbreath Web Client
 * Handles equipment animation state and sprite ID calculations
 * Same as CharacterAnimation but for equipment rendering
 */

class EquipmentsAnimation {
    constructor() {
        // Animation state
        this.currentPose = 5;  // Default to peace idle
        this.maxFrames = 8;    // Frames in current animation
        this.animSpeed = 100;  // ms per frame
        
        // Frame management
        this.frame = 0;        // Current frame within animation
        this.totalElapsed = 0; // Total time elapsed in current animation cycle
        this.mode = 'idle';    // Current animation mode
    }
    
    /**
     * Get the animation frame number for current sprite
     * Based on C++ code: _tmp_cFrame is used for animation within a direction
     * Body sprites: Each direction is a SEPARATE sprite object
     * @returns {number} - Animation frame (0-7 or 0-11 depending on sprite)
     */
    getCurrentFrame() {
        // Return just the animation frame within the current direction
        // The direction is used to select WHICH sprite object to use
        return this.frame;
    }
    
    /**
     * Update animation frame based on elapsed time
     * Uses aggressive frame skipping to guarantee animations finish on time
     * @param {number} deltaTime - Time since last update in ms
     * @returns {Object} - { frameChanged: boolean, cycleComplete: boolean }
     */
    update(deltaTime) {
        this.totalElapsed += deltaTime;
        
        let frameChanged = false;
        let cycleComplete = false;
        
        const oldFrame = this.frame;
        
        // Special handling for different animation modes
        if (this.mode === 'dead') {
            // Dead animation is static (no loop)
            this.frame = 7;
            return { frameChanged: oldFrame !== this.frame, cycleComplete: false };
        }
        
        // Calculate total animation duration
        const totalAnimationTime = this.maxFrames * this.animSpeed;
        
        // Check if animation cycle is complete
        if (this.totalElapsed >= totalAnimationTime) {
            if (this.mode === 'dying') {
                // Dying animation stops at the end and transitions to dead
                this.mode = 'dead';
                this.setMode('dead', 0);
                this.frame = 7;
                this.totalElapsed = 0;
                return { frameChanged: true, cycleComplete: true };
            } else {
                // Normal animation loops
                this.frame = 0;
                this.totalElapsed = this.totalElapsed % totalAnimationTime; // Carry over excess time
                cycleComplete = true;
                frameChanged = true;
            }
        } else {
            // Calculate target frame based on total elapsed time
            // This naturally handles frame skipping when running slow
            const targetFrame = Math.floor(this.totalElapsed / this.animSpeed);
            
            if (targetFrame > this.frame && targetFrame < this.maxFrames) {
                this.frame = targetFrame;
                frameChanged = true;
            }
        }
        
        return { frameChanged, cycleComplete };
    }
    
    /**
     * Set mode and configure pose, frames, and speed
     * @param {string} mode - Animation mode
     * @param {number} appr2 - Appearance value containing weapon information
     */
    setMode(mode, appr2) {
        this.mode = mode;
        this.frame = 0;
        // Determine pose based on mode and weapon
        const hasWeapon = (appr2 & 0xF000) !== 0;
        const weaponType = (appr2 & 0x0FF0) >> 4;
        // Only types 40-43 are actual bows (40-41: regular, 42: Fire Bow, 43: Direct Bow)
        // 44: Storm Bringer is a sword-like weapon, 45-48: Kloness weapons are NOT bows
        const isBow = (weaponType >= 40 && weaponType <= 43);
        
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
                this.maxFrames = 16;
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
                this.maxFrames = 4;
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
     * Reset animation to first frame
     */
    reset() {
        this.frame = 0;
        this.lastFrameTime = 0;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = EquipmentsAnimation;
}

