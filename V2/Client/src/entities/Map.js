/**
 * Map.js - Map rendering system
 * Following the exact logic from Game.cpp DrawBackground() and DrawObjects()
 */

class WorldMap {
    constructor(amdData, spriteProvider) {
        this.name = amdData.name;
        this.width = amdData.width;
        this.height = amdData.height;
        this.tiles = amdData.tiles;
        
        // Sprite provider (C++ uses m_pTileSpr[] for ALL sprites - tiles, objects, trees, buildings)
        this.getSprite = spriteProvider;
        
        // Camera position
        this.viewPointX = 0;
        this.viewPointY = 0;
        
        // Pivot point (for maps with offset)
        this.pivotX = 0;
        this.pivotY = 0;
        
        // Constants from C++ code
        this.TILE_SIZE = 32;
    }
    
    /**
     * Set camera position (in pixels)
     */
    setCamera(x, y) {
        this.viewPointX = Math.floor(x);
        this.viewPointY = Math.floor(y);
    }
    
    /**
     * Draw background tiles
     * Following Game.cpp DrawBackground() logic (line 15307)
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {number} canvasWidth - Canvas width
     * @param {number} canvasHeight - Canvas height
     * @param {number} sDivX - Camera division X (from UpdateScreen_OnGame)
     * @param {number} sModX - Camera modulo X
     * @param {number} sDivY - Camera division Y
     * @param {number} sModY - Camera modulo Y
     */
    async drawBackground(ctx, canvasWidth, canvasHeight, sDivX, sModX, sDivY, sModY) {
        const tileSize = this.TILE_SIZE;
        
        // Calculate tile range
        // C++ code: for (iy = -sModY; iy < 427+48 ; iy += 32)
        // C++ code: for (ix = -sModX; ix < 640+48 ; ix += 32)
        const startY = -sModY;
        const endY = canvasHeight + 48;
        const startX = -sModX;
        const endX = canvasWidth + 48;
        
        // C++ line 15318
        let indexY = sDivY + this.pivotY;
        
        // C++ line 15319: for (iy = -sModY; iy < 427+48 ; iy += 32)
        for (let iy = startY; iy < endY; iy += tileSize) {
            // C++ line 15321
            let indexX = sDivX + this.pivotX;
            
            // C++ line 15322: for (ix = -sModX; ix < 640+48 ; ix += 32)
            for (let ix = startX; ix < endX; ix += tileSize) {
                // Check bounds
                if (indexX >= 0 && indexX < this.width && indexY >= 0 && indexY < this.height) {
                    // C++ line 15323-15324
                    const tile = this.tiles[indexX][indexY];  // C++ uses m_tile[x][y]
                    
                    if (tile && tile.tileSprite >= 0) {
                        const sprite = await this.getSprite(tile.tileSprite);
                        const frame = tile.tileSpriteFrame || 0;
                        
                        if (sprite && sprite.totalFrames > 0) {
                            // C++ line 15325: draws to buffer at ix-16+sModX, then blits from sModX
                            // Net effect: appears at ix-16 on screen
                            // Since we're NOT using pre-render buffer, draw directly at ix-16
                            await sprite.draw(ctx, ix - 16, iy - 16, frame);
                        } else {
                            // Fallback: draw colored tile
                            this._drawFallbackTile(ctx, ix, iy, tileSize, tile);
                        }
                    }
                }
                
                // C++ line 15326
                indexX++;
            }
            // C++ line 15328
            indexY++;
        }
    }
    
    /**
     * Draw objects (buildings, trees, decorations, etc.)
     * Following Game.cpp DrawObjects() logic (line 1955)
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {number} canvasWidth - Canvas width
     * @param {number} canvasHeight - Canvas height
     * @param {number} sDivX - Camera division X (from UpdateScreen_OnGame)
     * @param {number} sModX - Camera modulo X
     * @param {number} sDivY - Camera division Y
     * @param {number} sModY - Camera modulo Y
     */
    async drawObjects(ctx, canvasWidth, canvasHeight, sDivX, sModX, sDivY, sModY) {
        const tileSize = this.TILE_SIZE;
        
        // CRITICAL: Extended rendering range to handle large sprites
        // C++ code line 1981-1983:
        // indexY = sDivY + sPivotY - 7;
        // for (iy = -sModY-224; iy <= 427+352; iy += 32)
        // for (ix = -sModX-128 ; ix <= 640 + 128; ix += 32)
        
        const startY = -sModY - 224;  // 7 tiles up (224 = 7 * 32)
        const endY = canvasHeight + 352;  // 11 tiles down (352 = 11 * 32)
        const startX = -sModX - 128;  // 4 tiles left (128 = 4 * 32)
        const endX = canvasWidth + 128;  // 4 tiles right
        
        let indexY = sDivY + this.pivotY - 7;
        
        for (let iy = startY; iy <= endY; iy += tileSize) {
            let indexX = sDivX + this.pivotX - 4;
            
            for (let ix = startX; ix <= endX; ix += tileSize) {
                // Check bounds
                if (indexX >= 0 && indexX < this.width && indexY >= 0 && indexY < this.height) {
                    const tile = this.tiles[indexX][indexY];  // C++ uses m_tile[x][y]
                    
                    if (tile && tile.objectSprite > 0) {
                        const sObjSpr = tile.objectSprite;
                        const sObjSprFrame = tile.objectSpriteFrame || 0;
                        
                        const sprite = await this.getSprite(sObjSpr);
                        
                        if (sprite && sprite.totalFrames > 0) {
                            // C++ code line 2231:
                            // m_pTileSpr[sObjSpr]->PutSpriteFast(ix - 16, iy - 16, sObjSprFrame, dwTime);
                            // Objects drawn directly at ix-16, iy-16 (same as our background)
                            await sprite.draw(ctx, ix - 16, iy - 16, sObjSprFrame);
                        }
                    }
                }
                
                indexX++;
            }
            indexY++;
        }
    }
    
    /**
     * Render complete map (background + objects)
     * @param {CanvasRenderingContext2D} ctx - Canvas context
     * @param {number} canvasWidth - Canvas width
     * @param {number} canvasHeight - Canvas height
     * @param {Object} options - Rendering options
     */
    async render(ctx, canvasWidth, canvasHeight, options = {}) {
        const showGround = options.showGround !== undefined ? options.showGround : true;
        const showObjects = options.showObjects !== undefined ? options.showObjects : true;
        
        // Calculate camera division and modulo ONCE (C++ UpdateScreen_OnGame lines 32224-32232)
        // CRITICAL: Both DrawBackground and DrawObjects must use the SAME values!
        const tileSize = this.TILE_SIZE;
        const sPivotX = this.pivotX;
        const sPivotY = this.pivotY;
        
        // C++ code (lines 32227-32232):
        // sVal = m_sViewPointX - (sPivotX*32);
        // sDivX = sVal / 32;  // C++ integer division truncates towards zero
        // sModX = sVal % 32;
        const sVal_X = this.viewPointX - (sPivotX * tileSize);
        const sDivX = Math.trunc(sVal_X / tileSize);  // Match C++ integer division
        const sModX = sVal_X % tileSize;
        
        const sVal_Y = this.viewPointY - (sPivotY * tileSize);
        const sDivY = Math.trunc(sVal_Y / tileSize);  // Match C++ integer division
        const sModY = sVal_Y % tileSize;
        
        // Debug camera values (only log once per second to avoid spam)
        if (!this._lastDebugTime || Date.now() - this._lastDebugTime > 1000) {
            console.log('📐 Camera values:', {
                viewPoint: `(${this.viewPointX}, ${this.viewPointY})`,
                pivot: `(${sPivotX}, ${sPivotY})`,
                sVal: `(${sVal_X}, ${sVal_Y})`,
                sDivMod: `sDivX=${sDivX}, sModX=${sModX}, sDivY=${sDivY}, sModY=${sModY}`
            });
            this._lastDebugTime = Date.now();
        }
        
        // Draw in correct order: background first, then objects
        // Following C++ UpdateScreen_OnGame() lines 32234-32239
        if (showGround) {
            await this.drawBackground(ctx, canvasWidth, canvasHeight, sDivX, sModX, sDivY, sModY);
        }
        
        if (showObjects) {
            await this.drawObjects(ctx, canvasWidth, canvasHeight, sDivX, sModX, sDivY, sModY);
        }
    }
    
    /**
     * Fallback tile rendering when sprite is not available
     */
    _drawFallbackTile(ctx, x, y, size, tile) {
        let color;
        if (!tile.isMoveAllowed) {
            color = '#2a2a2a'; // Blocked - dark
        } else if (tile.isTeleport) {
            color = '#1a4a7a'; // Teleport - blue
        } else {
            const greenValue = 35 + (tile.tileSprite % 4) * 15;
            color = `rgb(15, ${greenValue}, 15)`;
        }
        
        ctx.fillStyle = color;
        ctx.fillRect(x, y, size, size);
    }
    
    /**
     * Get tile at world coordinates
     */
    getTileAt(worldX, worldY) {
        const tileX = Math.floor(worldX / this.TILE_SIZE);
        const tileY = Math.floor(worldY / this.TILE_SIZE);
        
        if (tileX >= 0 && tileX < this.width && tileY >= 0 && tileY < this.height) {
            return this.tiles[tileX][tileY];  // C++ uses m_tile[x][y]
        }
        
        return null;
    }
    
    /**
     * Convert screen coordinates to world coordinates
     */
    screenToWorld(screenX, screenY) {
        return {
            x: screenX + this.viewPointX,
            y: screenY + this.viewPointY
        };
    }
    
    /**
     * Convert world coordinates to screen coordinates
     */
    worldToScreen(worldX, worldY) {
        return {
            x: worldX - this.viewPointX,
            y: worldY - this.viewPointY
        };
    }
}

// Export for use in other modules
if (typeof window !== 'undefined') {
    window.WorldMap = WorldMap;
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = WorldMap;
}

