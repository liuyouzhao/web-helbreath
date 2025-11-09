class Movement {
    constructor(options = {}) {
        this.options = options || {};
        this.speedTiltMult = typeof this.options.speedTiltMult === 'number' ? this.options.speedTiltMult : 1.414;
    }

    move(x, y, speed, dir) {
        let dx = 0;
        let dy = 0;
        const d = (dir | 0) & 7;

        switch (d) {
            case 0: // up
                dy = -speed;
                break;
            case 1: // up-right
                dx = speed * this.speedTiltMult;
                dy = -speed * this.speedTiltMult;
                break;
            case 2: // right
                dx = speed;
                break;
            case 3: // down-right
                dx = speed * this.speedTiltMult;
                dy = speed * this.speedTiltMult;
                break;
            case 4: // down
                dy = speed;
                break;
            case 5: // down-left
                dx = -speed * this.speedTiltMult;
                dy = speed * this.speedTiltMult;
                break;
            case 6: // left
                dx = -speed;
                break;
            case 7: // up-left
                dx = -speed * this.speedTiltMult;
                dy = -speed * this.speedTiltMult;
                break;
            default:
                break;
        }

        return { x: x + dx, y: y + dy };
    }

    /**
     * Smoothly blend an offline position toward an online ground-truth position.
     * @param {number} offlineX
     * @param {number} offlineY
     * @param {number} onlineX
     * @param {number} onlineY
     * @param {number} alpha - blend factor (0..1), default 0.5
     * @returns {{x:number,y:number}}
     */
    smoothTowards(offlineX, offlineY, onlineX, onlineY, alpha = 0.5) {
        const a = Math.max(0, Math.min(1, alpha));
        const inv = 1 - a;
        return {
            x: offlineX * inv + onlineX * a,
            y: offlineY * inv + onlineY * a
        };
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Movement;
}


