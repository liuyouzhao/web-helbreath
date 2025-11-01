/**
 * Main Renderer for Helbreath Web Client
 * Handles all canvas rendering operations
 */

class Renderer {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d', {
            alpha: false,
            desynchronized: true
        });
        
        // Clip area (for rendering optimization) - MUST be initialized before resize()
        this.clipArea = {
            left: 0,
            top: 0,
            right: 0,
            bottom: 0
        };
        
        // Camera position
        this.camera = {
            x: 0,
            y: 0
        };
        
        // Rendering statistics
        this.stats = {
            fps: 0,
            drawCalls: 0,
            lastFrameTime: 0
        };
        
        // Set canvas size (must be after clipArea initialization)
        this.resize();
        
        // Enable image smoothing control
        this.setPixelated(true);
    }
    
    /**
     * Resize canvas to fit window
     */
    resize() {
        // Use internal resolution but scale to window
        const scaleX = window.innerWidth / HB_CONSTANTS.SCREEN.WIDTH;
        const scaleY = window.innerHeight / HB_CONSTANTS.SCREEN.HEIGHT;
        const scale = Math.min(scaleX, scaleY);
        
        this.canvas.width = HB_CONSTANTS.SCREEN.WIDTH;
        this.canvas.height = HB_CONSTANTS.SCREEN.HEIGHT;
        
        // Scale canvas using CSS
        this.canvas.style.width = `${HB_CONSTANTS.SCREEN.WIDTH * scale}px`;
        this.canvas.style.height = `${HB_CONSTANTS.SCREEN.HEIGHT * scale}px`;
        
        this.clipArea.right = this.canvas.width;
        this.clipArea.bottom = this.canvas.height;
    }
    
    /**
     * Set pixelated rendering (no smoothing)
     * @param {boolean} enabled 
     */
    setPixelated(enabled) {
        this.ctx.imageSmoothingEnabled = !enabled;
        this.ctx.mozImageSmoothingEnabled = !enabled;
        this.ctx.webkitImageSmoothingEnabled = !enabled;
        this.ctx.msImageSmoothingEnabled = !enabled;
    }
    
    /**
     * Clear the canvas
     * @param {string} color - Fill color
     */
    clear(color = '#000000') {
        this.ctx.fillStyle = color;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        this.stats.drawCalls = 0;
    }
    
    /**
     * Set camera position
     * @param {number} x 
     * @param {number} y 
     */
    setCamera(x, y) {
        this.camera.x = x;
        this.camera.y = y;
    }
    
    /**
     * Transform world coordinates to screen coordinates
     * @param {number} x 
     * @param {number} y 
     */
    worldToScreen(x, y) {
        return {
            x: x - this.camera.x,
            y: y - this.camera.y
        };
    }
    
    /**
     * Transform screen coordinates to world coordinates
     * @param {number} x 
     * @param {number} y 
     */
    screenToWorld(x, y) {
        return {
            x: x + this.camera.x,
            y: y + this.camera.y
        };
    }
    
    /**
     * Check if rectangle is visible in camera view
     * @param {number} x 
     * @param {number} y 
     * @param {number} width 
     * @param {number} height 
     */
    isVisible(x, y, width, height) {
        const screenPos = this.worldToScreen(x, y);
        
        return !(screenPos.x + width < this.clipArea.left ||
                screenPos.x > this.clipArea.right ||
                screenPos.y + height < this.clipArea.top ||
                screenPos.y > this.clipArea.bottom);
    }
    
    /**
     * Draw a sprite
     * @param {Sprite} sprite 
     * @param {number} x 
     * @param {number} y 
     * @param {number} frame 
     * @param {Object} options 
     */
    drawSprite(sprite, x, y, frame, options = {}) {
        if (!sprite) return;
        
        const screenPos = this.worldToScreen(x, y);
        
        // Frustum culling
        const bounds = sprite.getBounds(screenPos.x, screenPos.y, frame);
        if (bounds && !this.isVisible(x, y, bounds.width, bounds.height)) {
            return;
        }
        
        sprite.draw(this.ctx, screenPos.x, screenPos.y, frame, options);
        this.stats.drawCalls++;
    }
    
    /**
     * Draw text
     * @param {string} text 
     * @param {number} x 
     * @param {number} y 
     * @param {Object} options 
     */
    drawText(text, x, y, options = {}) {
        const {
            color = '#FFFFFF',
            size = 12,
            font = 'monospace',
            align = 'left',
            baseline = 'top',
            shadow = false
        } = options;
        
        this.ctx.save();
        this.ctx.font = `${size}px ${font}`;
        this.ctx.fillStyle = color;
        this.ctx.textAlign = align;
        this.ctx.textBaseline = baseline;
        
        if (shadow) {
            this.ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
            this.ctx.shadowBlur = 2;
            this.ctx.shadowOffsetX = 1;
            this.ctx.shadowOffsetY = 1;
        }
        
        this.ctx.fillText(text, x, y);
        this.ctx.restore();
        this.stats.drawCalls++;
    }
    
    /**
     * Draw rectangle
     * @param {number} x 
     * @param {number} y 
     * @param {number} width 
     * @param {number} height 
     * @param {string} color 
     * @param {boolean} fill 
     */
    drawRect(x, y, width, height, color = '#FFFFFF', fill = false) {
        this.ctx.save();
        
        if (fill) {
            this.ctx.fillStyle = color;
            this.ctx.fillRect(x, y, width, height);
        } else {
            this.ctx.strokeStyle = color;
            this.ctx.strokeRect(x, y, width, height);
        }
        
        this.ctx.restore();
        this.stats.drawCalls++;
    }
    
    /**
     * Draw line
     * @param {number} x1 
     * @param {number} y1 
     * @param {number} x2 
     * @param {number} y2 
     * @param {string} color 
     * @param {number} width 
     */
    drawLine(x1, y1, x2, y2, color = '#FFFFFF', width = 1) {
        this.ctx.save();
        this.ctx.strokeStyle = color;
        this.ctx.lineWidth = width;
        this.ctx.beginPath();
        this.ctx.moveTo(x1, y1);
        this.ctx.lineTo(x2, y2);
        this.ctx.stroke();
        this.ctx.restore();
        this.stats.drawCalls++;
    }
    
    /**
     * Draw FPS counter
     */
    drawFPS() {
        this.drawText(`FPS: ${this.stats.fps}`, 10, 10, {
            color: '#00FF00',
            shadow: true
        });
        
        this.drawText(`Draw Calls: ${this.stats.drawCalls}`, 10, 25, {
            color: '#00FF00',
            size: 10,
            shadow: true
        });
    }
    
    /**
     * Update FPS counter
     * @param {number} currentTime 
     */
    updateFPS(currentTime) {
        if (this.stats.lastFrameTime > 0) {
            const delta = currentTime - this.stats.lastFrameTime;
            this.stats.fps = Math.round(1000 / delta);
        }
        this.stats.lastFrameTime = currentTime;
    }
    
    /**
     * Begin rendering frame
     */
    beginFrame() {
        this.clear('#000000');
    }
    
    /**
     * End rendering frame
     */
    endFrame() {
        // Rendering complete
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = Renderer;
}

