/**
 * Sprite class for Helbreath Web Client
 * Ported from Sprite.cpp
 */

class Sprite {
    constructor(imageData, name, options = {}) {
        this.name = name;
        this.imageData = imageData.imageData;
        this.brushes = imageData.brushes || [];
        this.width = imageData.width;
        this.height = imageData.height;
        this.totalFrames = this.brushes.length;
        this.options = options;
        
        // Create canvas for rendering
        this.canvas = HBUtils.createCanvasFromImageData(this.imageData);
        this.ctx = this.canvas.getContext('2d');
        
        // Extract color key (transparency) from first pixel
        const data = this.imageData.data;
        this.colorKey = {
            r: data[0],
            g: data[1],
            b: data[2]
        };
        
        // Pre-process for transparency
        this.processTransparency();
        
        this.refTime = 0;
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
                if (data[i] <= 7 && data[i + 1] === 0 && data[i + 2] === 0 && data[i + 3] > 0) {
                    data[i + 3] = 0; // Make it transparent
                }
            }
        }
        
        // Update canvas with transparent image
        this.ctx.putImageData(this.imageData, 0, 0);
    }
    
    /**
     * Draw sprite frame at position
     * @param {CanvasRenderingContext2D} ctx - Target canvas context
     * @param {number} x - X position
     * @param {number} y - Y position
     * @param {number} frame - Frame number
     * @param {Object} options - Rendering options
     */
    draw(ctx, x, y, frame, options = {}) {
        if (frame < 0 || frame >= this.totalFrames) {
            return false;
        }
        
        const brush = this.brushes[frame];
        if (!brush) {
            return false;
        }
        
        const {
            alpha = 1.0,
            flipX = false,
            flipY = false,
            scale = 1.0,
            rotation = 0,
            tint = null
        } = options;
        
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
        
        // If tint is specified, create a tinted version of the sprite
        // Tints are RGB OFFSETS (addition), so check if any offset is non-zero
        if (tint && (tint.r !== 0 || tint.g !== 0 || tint.b !== 0)) {
            // Create temporary canvas for tinted sprite
            const tempCanvas = document.createElement('canvas');
            tempCanvas.width = szx;
            tempCanvas.height = szy;
            const tempCtx = tempCanvas.getContext('2d');
            
            // Draw the sprite region
            tempCtx.drawImage(this.canvas, sx, sy, szx, szy, 0, 0, szx, szy);
            
            // Apply color multiplication to non-transparent pixels only
            const imageData = tempCtx.getImageData(0, 0, szx, szy);
            const pixels = imageData.data;
            
            for (let i = 0; i < pixels.length; i += 4) {
                if (pixels[i + 3] > 0) { // Only tint non-transparent pixels
                    // Ported from Sprite.cpp lines 2374-2385 (16-bit RGB565 color addition with lookup tables)
                    // G_iAddTable31/63: clamp(sourceColor + offset, 1, maxValue)
                    // We use 8-bit (0-255) instead of 5-bit/6-bit, so scale accordingly
                    // Note: minimum is 1 (not 0) to prevent complete blackening - this is intentional in C++
                    pixels[i + 0] = Math.max(15, Math.min(200, pixels[i + 0] + tint.r * 5)); // R
                    pixels[i + 1] = Math.max(15, Math.min(200, pixels[i + 1] + tint.g * 5)); // G
                    pixels[i + 2] = Math.max(15, Math.min(200, pixels[i + 2] + tint.b * 5)); // B
                }
            }
            
            tempCtx.putImageData(imageData, 0, 0);
            
            // Draw the tinted sprite
            if (rotation !== 0 || flipX || flipY) {
                ctx.translate(dX + dW / 2, dY + dH / 2);
                if (rotation !== 0) ctx.rotate(rotation * Math.PI / 180);
                if (flipX) ctx.scale(-1, 1);
                if (flipY) ctx.scale(1, -1);
                ctx.translate(-dW / 2, -dH / 2);
                ctx.drawImage(tempCanvas, 0, 0, szx, szy, 0, 0, dW, dH);
            } else {
                ctx.drawImage(tempCanvas, 0, 0, szx, szy, dX, dY, dW, dH);
            }
        } else {
            // No tint, draw normally
            if (rotation !== 0 || flipX || flipY) {
                ctx.translate(dX + dW / 2, dY + dH / 2);
                if (rotation !== 0) ctx.rotate(rotation * Math.PI / 180);
                if (flipX) ctx.scale(-1, 1);
                if (flipY) ctx.scale(1, -1);
                ctx.translate(-dW / 2, -dH / 2);
                ctx.drawImage(this.canvas, sx, sy, szx, szy, 0, 0, dW, dH);
            } else {
                ctx.drawImage(this.canvas, sx, sy, szx, szy, dX, dY, dW, dH);
            }
        }
        
        ctx.restore();
        
        return true;
    }
    
    /**
     * Draw sprite with transparency effect
     * @param {CanvasRenderingContext2D} ctx 
     * @param {number} x 
     * @param {number} y 
     * @param {number} frame 
     * @param {number} alphaPercent - 0-100
     */
    drawTransparent(ctx, x, y, frame, alphaPercent = 50) {
        return this.draw(ctx, x, y, frame, { alpha: alphaPercent / 100 });
    }
    
    /**
     * Draw sprite with RGB tint
     * @param {CanvasRenderingContext2D} ctx 
     * @param {number} x 
     * @param {number} y 
     * @param {number} frame 
     * @param {number} r - Red (0-255)
     * @param {number} g - Green (0-255)
     * @param {number} b - Blue (0-255)
     */
    drawWithTint(ctx, x, y, frame, r, g, b) {
        return this.draw(ctx, x, y, frame, { tint: { r, g, b } });
    }
    
    /**
     * Draw sprite as shadow
     * @param {CanvasRenderingContext2D} ctx 
     * @param {number} x 
     * @param {number} y 
     * @param {number} frame 
     */
    drawShadow(ctx, x, y, frame) {
        return this.draw(ctx, x, y, frame, { 
            alpha: 0.3,
            tint: { r: 0, g: 0, b: 0 }
        });
    }
    
    /**
     * Check if point collides with sprite
     * @param {number} x - Sprite X position
     * @param {number} y - Sprite Y position
     * @param {number} frame - Frame number
     * @param {number} pointX - Point X
     * @param {number} pointY - Point Y
     */
    checkCollision(x, y, frame, pointX, pointY) {
        if (frame < 0 || frame >= this.totalFrames) {
            return false;
        }
        
        const brush = this.brushes[frame];
        const dX = x + brush.pvx;
        const dY = y + brush.pvy;
        
        // Simple bounding box collision
        if (pointX >= dX && pointX < dX + brush.szx &&
            pointY >= dY && pointY < dY + brush.szy) {
            
            // Check pixel-perfect collision
            const localX = Math.floor(pointX - dX + brush.sx);
            const localY = Math.floor(pointY - dY + brush.sy);
            
            if (localX >= 0 && localX < this.width && 
                localY >= 0 && localY < this.height) {
                
                const idx = (localY * this.width + localX) * 4;
                const alpha = this.imageData.data[idx + 3];
                
                return alpha > 0;
            }
        }
        
        return false;
    }
    
    /**
     * Get bounding rectangle for frame
     * @param {number} x 
     * @param {number} y 
     * @param {number} frame 
     */
    getBounds(x, y, frame) {
        if (frame < 0 || frame >= this.totalFrames) {
            return null;
        }
        
        const brush = this.brushes[frame];
        return {
            x: x + brush.pvx,
            y: y + brush.pvy,
            width: brush.szx,
            height: brush.szy
        };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Sprite;
}

