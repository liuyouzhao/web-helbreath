/**
 * Simple camera that can follow a single entity, and keep track of view and grid rectangles.
 * Uses Rect and GridRect from /math/ for rectangle handling.
 */

// Assume Rect and GridRect are available globally (included by a script tag)
// If not, expose a warning.
if (typeof Rect === "undefined" || typeof GridRect === "undefined") {
    console.warn("[Camera] Rect or GridRect not defined. Ensure /math/Rect.js and /math/GridRect.js are loaded first.");
}

class Camera {
    /**
     * @param {number} viewportWidth
     * @param {number} viewportHeight
     * @param {Object} options
     * @param {number} [options.x=0]
     * @param {number} [options.y=0]
     * @param {number} options.gridWidth
     * @param {number} options.gridHeight
     * @param {number} [options.gridNumX=0]
     * @param {number} [options.gridNumY=0]
     */
    constructor(viewportWidth, viewportHeight, options = {}) {
        this.viewportWidth = viewportWidth;
        this.viewportHeight = viewportHeight;
        this.gridWidth = options.gridWidth;
        this.gridHeight = options.gridHeight;
        this.gridNumX = options.gridNumX || 0;
        this.gridNumY = options.gridNumY || 0;
        this.x = options.x || 0;
        this.y = options.y || 0;
        this.boundEntity = null;

        this.viewPixelRect = new Rect(this.x, this.y, this.viewportWidth, this.viewportHeight);

        this.viewGridRect = new GridRect(
                this.gridWidth ? Math.floor(this.x / this.gridWidth) : 0,
                this.gridHeight ? Math.floor(this.y / this.gridHeight) : 0,
                this.gridWidth ? Math.ceil(this.viewportWidth / this.gridWidth) : 0,
                this.gridHeight ? Math.ceil(this.viewportHeight / this.gridHeight) : 0
            );
    }

    /**
     * Set camera to a specific location and update rects.
     * @param {number} x
     * @param {number} y
     */
    setLocation(x, y) {
        this.x = x;
        this.y = y;
        if (this.viewPixelRect)
            this.viewPixelRect.set(this.x, this.y, this.viewportWidth, this.viewportHeight);

        if (this.viewGridRect && this.gridWidth && this.gridHeight) {
            const gridLeft = Math.floor(this.x / this.gridWidth);
            const gridTop = Math.floor(this.y / this.gridHeight);
            const gridW = Math.ceil(this.viewportWidth / this.gridWidth);
            const gridH = Math.ceil(this.viewportHeight / this.gridHeight);
            this.viewGridRect.set(gridLeft, gridTop, gridW, gridH);
        }
    }

    /**
     * Bind the camera to an entity (e.g., a character with x/y properties).
     * @param {Object|null} entity
     */
    setBoundEntity(entity) {
        this.boundEntity = entity || null;
        if (this.boundEntity) {
            const ex = typeof this.boundEntity.x === 'number' ? this.boundEntity.x : 0;
            const ey = typeof this.boundEntity.y === 'number' ? this.boundEntity.y : 0;
            this.setLocation(ex, ey);
        }
    }

    /**
     * Update camera position to follow the bound entity, if any.
     * Clamps camera position to world bounds to prevent going outside the map.
     * Note: boundEntity provides center position, but setLocation expects top-left corner.
     */
    update() {
        if (!this.boundEntity) return;
        let centerX = this.x + this.viewportWidth / 2;
        let centerY = this.y + this.viewportHeight / 2;
        
        // Try to get position from boundEntity
        // For character dynamicObjects, prefer offlineX/offlineY (smooth interpolated position)
        // Otherwise fall back to x/y
        try {
            // Directly access offlineX/offlineY (for CharacterObject dynamicObjects)
            // GameObjectMovementSystem updates these properties every frame
            const offlineX = this.boundEntity.offlineX;
            const offlineY = this.boundEntity.offlineY;
            
            if (typeof offlineX === 'number' && !isNaN(offlineX)) {
                centerX = offlineX;
            } else if (typeof this.boundEntity.x === 'number' && !isNaN(this.boundEntity.x)) {
                // If x is grid position, convert to pixel center
                centerX = (this.boundEntity.x + 0.5) * this.gridWidth;
            }
            
            if (typeof offlineY === 'number' && !isNaN(offlineY)) {
                centerY = offlineY;
            } else if (typeof this.boundEntity.y === 'number' && !isNaN(this.boundEntity.y)) {
                // If y is grid position, convert to pixel center
                centerY = (this.boundEntity.y + 0.5) * this.gridHeight;
            }
        } catch (e) {
            // If accessing properties throws an error, use current position
        }
        
        // Clamp camera center position to world bounds
        const worldPixelWidth = this.gridNumX * this.gridWidth;
        const worldPixelHeight = this.gridNumY * this.gridHeight;
        
        // Clamp center X: should be between viewportWidth/2 and worldWidth - viewportWidth/2
        const minCenterX = this.viewportWidth / 2;
        const maxCenterX = worldPixelWidth - this.viewportWidth / 2;
        centerX = Math.max(minCenterX, Math.min(maxCenterX, centerX));
        
        // Clamp center Y: should be between viewportHeight/2 and worldHeight - viewportHeight/2
        const minCenterY = this.viewportHeight / 2;
        const maxCenterY = worldPixelHeight - this.viewportHeight / 2;
        centerY = Math.max(minCenterY, Math.min(maxCenterY, centerY));
        
        // Convert center position to top-left corner for setLocation
        const topLeftX = centerX - this.viewportWidth / 2;
        const topLeftY = centerY - this.viewportHeight / 2;
        
        this.setLocation(topLeftX, topLeftY);
    }

    /**
     * Returns a copy of the current view pixel rect.
     * @returns {Rect|null}
     */
    getViewRect() {
        return this.viewPixelRect ? this.viewPixelRect.clone() : null;
    }

    /**
     * Returns a copy of the current grid rect in view.
     * @returns {GridRect|null}
     */
    getGridRect() {
        return this.viewGridRect ? this.viewGridRect.clone() : null;
    }

    /**
     * Returns the grid indices currently at camera center.
     * @returns {{gridX: number, gridY: number}|null}
     */
    getCenterGridIndex() {
        if (!this.viewGridRect) return null;
        return {
            gridX: this.viewGridRect.cx,
            gridY: this.viewGridRect.cy
        };
    }
}

if (typeof window !== "undefined") {
    window.Camera = Camera;
}

