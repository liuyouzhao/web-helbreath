/**
 * BodyAnimation for Helbreath Web Client
 * Handles character body animation state and sprite ID calculations
 * Extracted from Character.js for separation of concerns
 */
class BodyAnimation {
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
        switch (mode) {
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
            case 'idle'|0:
                this.currentPose = 1;
                this.maxFrames = 8;
                this.animSpeed = 100;
                this.frame = 0;
                break;
            case 'attacking'|1:
                if (isBow) this.currentPose = 7;
                else this.currentPose = 6;
                this.maxFrames = 8;
                this.animSpeed = 50;
                this.frame = 0;
                break;
            case 'walking'|2:
                this.currentPose = 3;
                this.maxFrames = 8;
                this.animSpeed = 80;
                this.frame = 0;
                break;
            case 'running'|3:
                this.currentPose = 4;
                this.maxFrames = 8;
                this.animSpeed = 60;
                this.frame = 0;
                break;
            case 'casting'|4:
                this.currentPose = 8;
                this.maxFrames = 16;
                this.animSpeed = 70;
                this.frame = 0;
                break;
            case 'getitem'|5:
                this.currentPose = 9;
                this.maxFrames = 4;
                this.animSpeed = 150;
                this.frame = 0;
                break;
            case 'damaged'|6:
                this.currentPose = 10;
                this.maxFrames = 4;
                this.animSpeed = 70;
                this.frame = 0;
                break;
            case 'dying'|7:
                this.currentPose = 11;
                this.maxFrames = 8;
                this.animSpeed = 100;
                this.frame = 0;
                break;
            case 'dead'|8:
                this.currentPose = 11;
                this.maxFrames = 8;
                this.frame = 7;
                this.animSpeed = 0;
                break;
            default:
                this.currentPose = 0;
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
    module.exports = BodyAnimation;
}


