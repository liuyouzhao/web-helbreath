class Rect {
    /**
     * @param {number} x1 - left top corner x
     * @param {number} y1 - left top corner y
     * @param {number} w - width of the rectangle
     * @param {number} h - height of the rectangle
     */
    constructor(x1, y1, w, h) {
        this.x1 = x1;
        this.y1 = y1;
        this.w = w;
        this.h = h;
        this.x2 = x1 + w;
        this.y2 = y1 + h;
        this.cx = x1 + w / 2;
        this.cy = y1 + h / 2;
    }

    /**
     * Set the rectangle by left top corner and size
     * @param {number} x1
     * @param {number} y1
     * @param {number} w
     * @param {number} h
     */
    set(x1, y1, w, h) {
        this.x1 = x1;
        this.y1 = y1;
        this.w = w;
        this.h = h;
        return this.recalc();
    }

    /**
     * Checks if a point is inside the rectangle (inclusive).
     * @param {number} x
     * @param {number} y
     * @returns {boolean}
     */
    contains(x, y) {
        return (
            x >= this.x1 && x <= this.x2 &&
            y >= this.y1 && y <= this.y2
        );
    }

    /**
     * Update cached x2, y2, cx, cy from x1, y1, w, h
     */
    recalc() {
        this.x2 = this.x1 + this.w;
        this.y2 = this.y1 + this.h;
        this.cx = this.x1 + this.w / 2;
        this.cy = this.y1 + this.h / 2;
        return this;
    }

    /**
     * Returns a copy of this rect
     * @returns {Rect}
     */
    clone() {
        return new Rect(this.x1, this.y1, this.w, this.h);
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Rect;
}
