/**
 * EquipmentsAnimation for Helbreath Web Client
 * Handles equipment animation state and sprite ID calculations
 * Same as CharacterAnimation but for equipment rendering
 * */
class EquipmentsAnimation {
    constructor() {
        this.currentPose = 5;
        this.maxFrames = 8;
        this.animSpeed = 100;
        this.frame = 0;
        this.totalElapsed = 0;
        this.mode = 'idle';
    }

    getCurrentFrame() {
        return this.frame;
    }

    update(deltaTime) {
        if(this.animSpeed == 0) {
            this.totalElapsed = 0;
            return;
        }
        const totalAnimationTime = this.maxFrames * this.animSpeed;
        this.totalElapsed += deltaTime;
        if (this.totalElapsed >= totalAnimationTime) {
            this.frame = 0;
            this.totalElapsed = this.totalElapsed % totalAnimationTime;
        }
        else {
            const targetFrame = Math.floor(this.totalElapsed / this.animSpeed);
            if (targetFrame > this.frame && targetFrame < this.maxFrames) {
                this.frame = targetFrame;
            }
        }
    }


    setMode(mode, appr2) {
        this.mode = mode;
        this.frame = 0;
        this.totalElapsed = 0;
        const weaponType = (appr2 & 0x0FF0) >> 4;
        const isBow = (weaponType >= 40 && weaponType <= 43);
        // Convert mode to number if it's not already (handle both string and numeric modes)
        const numericMode = typeof mode === 'number' ? mode : (typeof mode === 'string' ? parseInt(mode) || 0 : 0);
        
        switch (numericMode) {
            case 100: /// Idle Peacefully
                this.currentPose = 0;
                this.maxFrames = 8;
                this.animSpeed = 100;
                this.frame = 0;
                break;
            case 101: /// Attacking Peacefully
                this.currentPose = 5;
                this.maxFrames = 8;
                this.animSpeed = 50;
                this.frame = 0;
                break;
            case 102: /// Walking peacefully
                this.currentPose = 2;
                this.maxFrames = 8;
                this.animSpeed = 80;
                this.frame = 0;
                break;
            case 0: /// Idle
                this.currentPose = 1;
                this.maxFrames = 8;
                this.animSpeed = 100;
                this.frame = 0;
                break;
            case 1: /// Attacking
                if (isBow) this.currentPose = 7;
                else this.currentPose = 6;
                this.maxFrames = 8;
                this.animSpeed = 50;
                this.frame = 0;
                break;
            case 2: /// Walking
                this.currentPose = 3;
                this.maxFrames = 8;
                this.animSpeed = 80;
                this.frame = 0;
                break;
            case 3: /// Running
                this.currentPose = 4;
                this.maxFrames = 8;
                this.animSpeed = 60;
                this.frame = 0;
                break;
            case 4: /// Casting
                this.currentPose = 8;
                this.maxFrames = 16;
                this.animSpeed = 70;
                this.frame = 0;
                break;
            case 5: /// Get Item (fast animation)
                this.currentPose = 9;
                this.maxFrames = 4;
                this.animSpeed = 150;
                this.frame = 0;
                break;
            default:
                // Default to idle animation for unknown poses
                this.currentPose = 1;
                this.maxFrames = 8;
                this.animSpeed = 100;
                this.frame = 0;
        }
    }

    reset() {
        this.frame = 0;
        this.lastFrameTime = 0;
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = EquipmentsAnimation;
}

