/**
 * Sprite class for Helbreath Web Client
 * Ported from Sprite.cpp
 */

// Global performance flag: Set to false to disable color tinting (improves performance)
window.ENABLE_COLOR_TINTING = window.ENABLE_COLOR_TINTING !== undefined ? window.ENABLE_COLOR_TINTING : true;

class Sprite {
    constructor(image, name, options = {}) {
        this.name = name;
        this.imageData = image.imageData;
        this.bitmap = null;
        this.brushes = image.brushes || [];
        this.width = image.width;
        this.height = image.height;
        this.totalFrames = this.brushes.length;
        this.options = options;
        
        // PixiJS resources (spritesheet manages all frames efficiently)
        this.pixiTexture = null;
        this.pixiSpritesheet = null;
        this.pixiFrameRects = [];
        this.pixiFrameTextures = [];  // Frame textures from spritesheet
        
        // Extract color key (transparency) from first pixel
        const data = this.imageData.data;
        this.colorKey = {
            r: data[0],
            g: data[1],
            b: data[2]
        };
        
        // Pre-process for transparency (modifies imageData in place)
        this.processTransparency();
        
        // Shrink brush rectangles if specified (removes dirty borders from PAK headers)
        // Must be done BEFORE processOriginal() creates the textures
        if (options.clearBorder) {
            this.shrinkBrushes(options.clearBorder);
        }
        
        // Note: processOriginal() is async and must be called explicitly after construction
        // Do NOT call it here in constructor - it will be called by SpriteManager.getSprite()
    }
    
    /**
     * Shrink brush rectangles to exclude dirty border pixels
     * The PAK file headers sometimes have oversized brush rectangles that include dirty borders
     * This adjusts the brush rectangles AND pivots to maintain correct positioning
     * @param {number} borderSize - Number of pixels to shrink on each side
     */
    shrinkBrushes(borderSize) {
        for (let i = 0; i < this.brushes.length; i++) {
            const brush = this.brushes[i];
            
            // Shrink the brush rectangle inward by borderSize pixels on all sides
            brush.sx += borderSize;   // Move left edge inward
            brush.sy += borderSize;   // Move top edge inward
            brush.szx -= borderSize * 2;  // Reduce width (left + right)
            brush.szy -= borderSize * 2;  // Reduce height (top + bottom)
            
            // Adjust pivot to compensate for rectangle shift
            // Since we moved sx and sy inward, the pivot needs to move in the opposite direction
            brush.pvx += borderSize;
            brush.pvy += borderSize;
            
            // Ensure we don't shrink to zero or negative
            if (brush.szx < 1) brush.szx = 1;
            if (brush.szy < 1) brush.szy = 1;
        }
    }
    
    /**
     * Process transparency based on color key
     */
    processTransparency() {
        const data = this.imageData.data;
        const { r, g, b } = this.colorKey;
        
        // C++ Sprite.cpp line 80: m_wColorKey = *wp (first pixel is color key)
        // Exact match only, as per C++ DirectDraw color key behavior
        for (let i = 0; i < data.length; i += 4) {
            if (data[i] === r && data[i + 1] === g && data[i + 2] === b) {
                data[i + 3] = 0;
            }
        }
        
        // Additional filtering: Remove pure black pixels if enabled
        // This fixes buggy weapon sprites (Axes, PickAxe) that have black masks
        if (this.options.filterBlackPixels) {
            for (let i = 0; i < data.length; i += 4) {
                // Check if pixel is pure black (0,0,0) and not already transparent
                if (data[i] <= 24 && data[i + 1] === 0 && data[i + 2] === 0 && data[i + 3] > 0) {
                    data[i + 3] = 0; // Make it transparent
                }
            }
        }
    }

    async processOriginal() {
        // Create ImageBitmap from processed imageData
        this.bitmap = await createImageBitmap(this.imageData);
        
        // Pre-initialize PixiJS resources (only if PixiJS is available)
        if (typeof PIXI !== 'undefined') {
            // Create ONE texture for entire sprite sheet
            this.pixiTexture = PIXI.Texture.from(this.bitmap);
            
            // Build spritesheet data (PixiJS format)
            const frames = {};
            for (let i = 0; i < this.brushes.length; i++) {
                const brush = this.brushes[i];
                this.pixiFrameRects[i] = new PIXI.Rectangle(brush.sx, brush.sy, brush.szx, brush.szy);
                
                // Add frame to spritesheet data
                frames[`frame_${i}`] = {
                    frame: { x: brush.sx, y: brush.sy, w: brush.szx, h: brush.szy },
                    sourceSize: { w: brush.szx, h: brush.szy },
                    spriteSourceSize: { x: 0, y: 0, w: brush.szx, h: brush.szy }
                };
            }
            
            // Create PIXI.Spritesheet
            this.pixiSpritesheet = new PIXI.Spritesheet(this.pixiTexture, {
                frames: frames,
                meta: {
                    scale: 1
                }
            });
            
            // Parse spritesheet (async)
            await this.pixiSpritesheet.parse();
            
            // Cache frame textures from spritesheet
            for (let i = 0; i < this.brushes.length; i++) {
                const frameKey = `frame_${i}`;
                this.pixiFrameTextures[i] = this.pixiSpritesheet.textures[frameKey];
            }
        }
    }


    /**
     * Draw using PixiJS (WebGL-based rendering with GPU-accelerated color tinting)
     * Uses ONE persistent PIXI.Sprite that is reused across all frames
     * @param {PIXI.Container} container - PixiJS container
     * @param {number} x - X position
     * @param {number} y - Y position  
     * @param {number} frame - Frame number
     * @param {Object} options - Rendering options
     */
    async drawPixi(container, x, y, frame, options = {}) {
        const brush = this.brushes[frame];
        if (!brush) return false;
        
        // Ensure sprite is fully processed before rendering
        if (!this.bitmap || !this.pixiTexture) {
            await this.processOriginal();
        }
        
        // Wait for spritesheet to be parsed if not ready
        if (this.pixiSpritesheet && !this.pixiSpritesheet.textures) {
            await this.pixiSpritesheet.parse();
            // Cache frame textures from spritesheet
            for (let i = 0; i < this.brushes.length; i++) {
                const frameKey = `frame_${i}`;
                this.pixiFrameTextures[i] = this.pixiSpritesheet.textures[frameKey];
            }
        }
        
        const frameTexture = this.pixiFrameTextures[frame];
        if (!frameTexture) {
            console.warn('PixiJS frame texture not ready for rendering');
            return false;
        }
        
        // Avoid destructuring (faster property access)
        //const alpha = options.alpha !== undefined ? options.alpha : 1.0;
        const scale = options.scale !== undefined ? options.scale : 1.0;
        const tint = options.tint;
        const zIndex = options.zIndex !== undefined ? options.zIndex : 0;
        const renderShadow = options.renderShadow || false;
        
        // Calculate final sprite position
        const spriteX = x + brush.pvx * scale;
        const spriteY = y + brush.pvy * scale;
        
        // // Render shadow BEFORE main sprite if enabled
        if (renderShadow && typeof SHADOW_RENDERER !== 'undefined') {
            SHADOW_RENDERER.render(
                container,
                frameTexture,
                spriteX,
                spriteY,
                zIndex
            );
        }
        
        // Get sprite from pool (reuse instead of creating new!)
        const sprite = window.PIXI_SPRITE_POOL.get();
        if (!sprite) return false;
        
        // Set texture and properties (avoid method calls where possible)
        sprite.texture = frameTexture;
        sprite.x = spriteX;
        sprite.y = spriteY;
        //sprite.scale.x = scale;  // Direct property (faster than .set())
        //sprite.scale.y = scale;
        //sprite.alpha = alpha;
        sprite.visible = true;
        //sprite.zIndex = zIndex;  // Set z-index for automatic PixiJS sorting
        
        if (tint && (tint.r !== 0 || tint.g !== 0 || tint.b !== 0)) {
            sprite.tint = this.rgbOffsetToPixiTint(tint);
        } else {
            sprite.tint = 0xFFFFFF;  // Reset to white
        }
        
        // Add to container
        container.addChild(sprite);
        
        return true;
    }
    
    /**
     * Convert RGB offset to PixiJS tint color (0xRRGGBB format)
     */
    rgbOffsetToPixiTint(tint) {
        // Base color is white (0xFFFFFF)
        // Apply offset (simplified - PixiJS uses multiplication, not addition)
        const r = Math.max(0, Math.min(255, 128 + tint.r * 5));
        const g = Math.max(0, Math.min(255, 128 + tint.g * 5));
        const b = Math.max(0, Math.min(255, 128 + tint.b * 5));
        
        return (r << 16) | (g << 8) | b;
    }
    
    /**
     * Destroy PixiJS resources (call when sprite sheet is no longer needed)
     */
    destroyPixiResources() {
        if (this.pixiSpritesheet) {
            this.pixiSpritesheet.destroy(true);
            this.pixiSpritesheet = null;
        }
        if (this.pixiTexture) {
            this.pixiTexture.destroy();
            this.pixiTexture = null;
        }
        this.pixiFrameRects = [];
        this.pixiFrameTextures = [];
    }
    
    async draw(ctx, x, y, frame, options = {}) {
        if (frame < 0 || frame >= this.totalFrames) {
            return false;
        }
        
        const brush = this.brushes[frame];
        if (!brush) {
            return false;
        }
        
        const {
            alpha = 1.0,
            scale = 1.0,
            tint = null
        } = options;
        
        // Detect if ctx is a PixiJS container
        if (ctx && ctx.isPixiContainer) {
            return await this.drawPixi(ctx, x, y, frame, options);
        }
        
        // Canvas 2D rendering (original path)
        // Get brush data (C++ Sprite.cpp lines 98-103)
        let sx = brush.sx;
        let sy = brush.sy;
        let szx = brush.szx;
        let szy = brush.szy;
        let pvx = brush.pvx;
        let pvy = brush.pvy;
        
        // Calculate destination position with pivot (C++ line 105-106)
        let dX = x + pvx * scale;
        let dY = y + pvy * scale;
        
        // Handle negative or out-of-bounds values with clipping (C++ lines 108-142)
        // C++ doesn't reject negative values, it clips them!
        if (szx < 0) {
            sx = sx + szx;
            szx = -szx;
        }
        if (szy < 0) {
            sy = sy + szy;
            szy = -szy;
        }
        
        // Skip if brush is completely invalid
        if (szx <= 0 || szy <= 0) {
            return false;
        }
        
        // Bounds check on sprite sheet
        if (sx < 0 || sy < 0 || sx + szx > this.width || sy + szy > this.height) {
            return false;
        }
        
        // Calculate destination size
        const dW = szx * scale;
        const dH = szy * scale;
        
        ctx.save();
        
        // Set alpha
        ctx.globalAlpha = alpha;

        // Canvas 2D: Use original bitmap (no color tinting support)
        // For color tinting, use PixiJS mode instead
        if (!this.bitmap) {
            console.warn('Bitmap not ready for Canvas 2D rendering');
            return false;
        }
        
        // Draw directly from bitmap
        ctx.drawImage(this.bitmap, sx, sy, szx, szy, dX, dY, dW, dH);

        
        ctx.restore();
        return true;
    }

}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Sprite;
}

