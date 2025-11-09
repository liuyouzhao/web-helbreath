/**
 * GridRect represents a rectangle region in a grid, where x and y are indexes of the grid's left-top cell.
 * Similar to Rect but for grid array indexes.
 */
class GridRect {
    /**
     * @param {number} gridX - left top grid index x (column)
     * @param {number} gridY - left top grid index y (row)
     * @param {number} gridW - width of rectangle in grid cells (number of columns)
     * @param {number} gridH - height of rectangle in grid cells (number of rows)
     */
    constructor(gridX, gridY, gridW, gridH) {
        this.x = gridX;
        this.y = gridY;
        this.w = gridW;
        this.h = gridH;
        this.x2 = gridX + gridW - 1;
        this.y2 = gridY + gridH - 1;
        this.cx = gridX + Math.floor(gridW / 2);
        this.cy = gridY + Math.floor(gridH / 2);
    }

    /**
     * Set the rectangle by left-top grid index and size.
     * @param {number} gridX
     * @param {number} gridY
     * @param {number} gridW
     * @param {number} gridH
     */
    set(gridX, gridY, gridW, gridH) {
        this.x = gridX;
        this.y = gridY;
        this.w = gridW;
        this.h = gridH;
        return this.recalc();
    }

    /**
     * Checks if a grid cell index is inside the GridRect (inclusive).
     * @param {number} col - x index (column)
     * @param {number} row - y index (row)
     * @returns {boolean}
     */
    contains(col, row) {
        return (
            col >= this.x && col <= this.x2 &&
            row >= this.y && row <= this.y2
        );
    }

    /**
     * Update cached x2, y2, cx, cy from x, y, w, h
     */
    recalc() {
        this.x2 = this.x + this.w - 1;
        this.y2 = this.y + this.h - 1;
        this.cx = this.x + Math.floor(this.w / 2);
        this.cy = this.y + Math.floor(this.h / 2);
        return this;
    }

    /**
     * Returns a copy of this GridRect
     * @returns {GridRect}
     */
    clone() {
        return new GridRect(this.x, this.y, this.w, this.h);
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = GridRect;
}
