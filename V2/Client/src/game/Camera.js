/**
 * Simple camera that can follow a single entity.
 */
class Camera {
    constructor(x = 0, y = 0) {
        this.x = x;
        this.y = y;
        this.boundEntity = null;
    }

    /**
     * Bind the camera to an entity (e.g., a character with x/y properties).
     * @param {Object|null} entity
     */
    setBoundEntity(entity) {
        this.boundEntity = entity || null;
        if (this.boundEntity) {
            this.x = this.boundEntity.x || 0;
            this.y = this.boundEntity.y || 0;
        }
    }

    /**
     * Update camera position to follow the bound entity, if any.
     */
    update() {
        if (!this.boundEntity) return;

        if (typeof this.boundEntity.x === 'number') {
            this.x = this.boundEntity.x;
        }

        if (typeof this.boundEntity.y === 'number') {
            this.y = this.boundEntity.y;
        }
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = Camera;
}


