/**
 * Tile and TileSpr classes for Helbreath Web Client
 * Ported from Tile.cpp and TileSpr.cpp
 */

class Tile {
    constructor() {
        this.sprite = null;
        this.frame = 0;
        this.tileIndex = -1;
        this.flags = 0;
        this.owner = null;
    }
    
    /**
     * Draw the tile
     * @param {Renderer} renderer 
     * @param {number} x 
     * @param {number} y 
     */
    draw(renderer, x, y) {
        if (this.sprite) {
            renderer.drawSprite(this.sprite, x, y, this.frame);
        }
    }
}

class TileSprite {
    constructor(sprite, name) {
        this.sprite = sprite;
        this.name = name;
    }
    
    /**
     * Draw tile sprite
     * @param {CanvasRenderingContext2D} ctx 
     * @param {number} x 
     * @param {number} y 
     * @param {number} frame 
     */
    draw(ctx, x, y, frame) {
        if (this.sprite) {
            this.sprite.draw(ctx, x, y, frame);
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { Tile, TileSprite };
}

