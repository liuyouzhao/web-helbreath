/**
 * GameMap.js - Encapsulated map management system
 * Following Game.cpp structure and logic
 * Same functionality as Game.js but encapsulated in a separate class
 */

class GameMap {
    constructor(canvasOrContainer) {
        // Support both Canvas 2D and PixiJS Container
        if (canvasOrContainer && canvasOrContainer.isPixiContainer) {
            // PixiJS Container mode
            this.container = canvasOrContainer;
            this.canvas = null;
            this.ctx = null;
            this.isPixiMode = true;
        } else {
            // Canvas 2D mode (for test-game-map.html)
            this.canvas = canvasOrContainer;
            this.ctx = canvasOrContainer.getContext('2d');
            this.container = null;
            this.isPixiMode = false;
            
            // Disable image smoothing for pixelated look
            this.ctx.imageSmoothingEnabled = false;
            this.ctx.mozImageSmoothingEnabled = false;
            this.ctx.webkitImageSmoothingEnabled = false;
        }
        
        // Game systems
        this.spriteManager = new SpriteManager();
        this.amdLoader = new AMDLoader();
        
        // Current map (C++ m_pMapData)
        this.currentMap = null;
        
        // Camera (C++ m_sViewPointX, m_sViewPointY)
        this.cameraX = 0;
        this.cameraY = 0;
        this.zoom = 1.0;
    }
    
    /**
     * Load a map
     * Following C++ Game::ChangeGameMode logic
     * @param {string} mapName - Map name (e.g., "ARESDEN", "ELVINE")
     * @param {Function} progressCallback - Optional callback(current, total, message)
     * @returns {Promise<Object>} Map info
     */
    async loadMap(mapName, progressCallback = null) {
        try {
            if (progressCallback) progressCallback(0, 100, 'Loading map file...');
            
            // Load AMD map file
            const mapPath = `resources/MAPDATA/${mapName}.AMD`;
            const amdData = await this.amdLoader.loadAMDFile(mapPath);
            
            console.log('AMD data loaded:', amdData);
            
            if (progressCallback) progressCallback(20, 100, 'Map loaded! Loading sprites...');
            
            // Load all sprite PAKs
            await this.spriteManager.loadMapSprites((current, total, msg) => {
                if (progressCallback) {
                    const progress = 20 + (current / total) * 50;
                    progressCallback(progress, 100, msg);
                }
            });
            
            if (progressCallback) progressCallback(70, 100, 'Creating map entity...');
            
            // Create WorldMap instance
            // Pass sprite getter function (C++ uses m_pTileSpr[spriteId])
            this.currentMap = new WorldMap(
                amdData,
                (spriteId) => this.spriteManager.getSprite(spriteId)
            );
            
            console.log('✅ Map loaded:', this.currentMap);
            
            if (progressCallback) progressCallback(100, 100, 'Complete!');
            
            return {
                name: amdData.name || mapName,
                width: amdData.width,
                height: amdData.height,
                spriteCount: this.spriteManager.getLoadedCount()
            };
            
        } catch (error) {
            console.error('Failed to load map:', error);
            throw error;
        }
    }
    
    /**
     * Render the current map
     * Following C++ Game::UpdateScreen_OnGame logic
     * @param {Object} options - Rendering options
     */
    async render(options = {}) {
        if (!this.currentMap) {
            if (this.isPixiMode) {
                // In PixiJS mode, just return if no map
                return;
            } else {
                this.ctx.fillStyle = '#000';
                this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
                this.ctx.fillStyle = '#00ff00';
                this.ctx.font = '20px monospace';
                this.ctx.textAlign = 'center';
                this.ctx.fillText('No map loaded', this.canvas.width / 2, this.canvas.height / 2);
                return;
            }
        }
        
        const {
            showGround = true,
            showObjects = true,
            showGrid = false,
            width = null,
            height = null
        } = options;
        
        // Update map camera position (C++ m_sViewPointX, m_sViewPointY)
        this.currentMap.setCamera(this.cameraX / this.zoom, this.cameraY / this.zoom);
        
        if (this.isPixiMode) {
            // PixiJS Container mode - render directly to container
            // Sprite.draw() will automatically detect PixiJS container and use drawPixi()
            // Note: tileContainer position stays at (0, 0), camera movement changes sprite positions
            const screenWidth = width || (this.container.parent && this.container.parent.width) || 1280;
            const screenHeight = height || (this.container.parent && this.container.parent.height) || 720;
            
            await this.currentMap.render(this.container, screenWidth, screenHeight, {
                showGround,
                showObjects
            });
        } else {
            // Canvas 2D mode (for test-game-map.html)
            // Clear canvas
            this.ctx.fillStyle = '#000';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            
            this.ctx.save();
            
            // Apply zoom
            if (this.zoom !== 1.0) {
                this.ctx.scale(this.zoom, this.zoom);
            }
            
            // Render map (follows C++ DrawBackground + DrawObjects)
            await this.currentMap.render(this.ctx, this.canvas.width / this.zoom, this.canvas.height / this.zoom, {
                showGround,
                showObjects
            });
            
            // Draw grid overlay
            if (showGrid && this.zoom > 0.3) {
                this._drawGrid();
            }
            
            this.ctx.restore();
        }
    }
    
    /**
     * Draw grid overlay
     * @private
     */
    _drawGrid() {
        if (!this.currentMap || this.isPixiMode || !this.ctx) return; // Grid only supported in Canvas 2D mode
        
        const tileSize = 32;
        const sPivotX = this.currentMap.pivotX;
        const sPivotY = this.currentMap.pivotY;
        const sVal_X = (this.cameraX / this.zoom) - (sPivotX * tileSize);
        const sModX = sVal_X % tileSize;
        const sVal_Y = (this.cameraY / this.zoom) - (sPivotY * tileSize);
        const sModY = sVal_Y % tileSize;
        
        this.ctx.strokeStyle = 'rgba(0, 255, 0, 0.15)';
        this.ctx.lineWidth = 1 / this.zoom;
        
        // Draw vertical lines
        for (let ix = -sModX; ix < this.canvas.width / this.zoom + tileSize; ix += tileSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(ix, 0);
            this.ctx.lineTo(ix, this.canvas.height / this.zoom);
            this.ctx.stroke();
        }
        
        // Draw horizontal lines
        for (let iy = -sModY; iy < this.canvas.height / this.zoom + tileSize; iy += tileSize) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, iy);
            this.ctx.lineTo(this.canvas.width / this.zoom, iy);
            this.ctx.stroke();
        }
    }
    
    /**
     * Set camera position
     * @param {number} x - Camera X in pixels
     * @param {number} y - Camera Y in pixels
     */
    setCamera(x, y) {
        this.cameraX = x;
        this.cameraY = y;
        
        if (this.currentMap) {
            if (this.isPixiMode) {
                // In PixiJS mode, camera bounds are handled by the container positioning
                // Just clamp to map bounds
                const maxX = Math.max(0, this.currentMap.width * 32 * this.zoom);
                const maxY = Math.max(0, this.currentMap.height * 32 * this.zoom);
                this.cameraX = Math.max(0, Math.min(maxX, this.cameraX));
                this.cameraY = Math.max(0, Math.min(maxY, this.cameraY));
            } else {
                // Canvas 2D mode - clamp to canvas bounds
                const maxX = Math.max(0, this.currentMap.width * 32 * this.zoom - this.canvas.width);
                const maxY = Math.max(0, this.currentMap.height * 32 * this.zoom - this.canvas.height);
                this.cameraX = Math.max(0, Math.min(maxX, this.cameraX));
                this.cameraY = Math.max(0, Math.min(maxY, this.cameraY));
            }
        }
    }
    
    /**
     * Reset camera to origin
     */
    resetCamera() {
        this.cameraX = 0;
        this.cameraY = 0;
        this.zoom = 1.0;
    }
    
    /**
     * Move camera by delta
     * @param {number} dx - Delta X
     * @param {number} dy - Delta Y
     */
    moveCamera(dx, dy) {
        this.setCamera(this.cameraX + dx, this.cameraY + dy);
    }
    
    /**
     * Set zoom level
     * @param {number} newZoom - Zoom level (0.1 to 4.0)
     */
    setZoom(newZoom) {
        this.zoom = Math.max(0.1, Math.min(4.0, newZoom));
    }
    
    /**
     * Get map info
     * @returns {Object|null}
     */
    getMapInfo() {
        if (!this.currentMap) return null;
        
        return {
            name: this.currentMap.name,
            width: this.currentMap.width,
            height: this.currentMap.height,
            camera: { x: this.cameraX, y: this.cameraY },
            zoom: this.zoom,
            loadedSprites: this.spriteManager.getLoadedCount()
        };
    }
}

// Export for use in other modules
if (typeof window !== 'undefined') {
    window.GameMap = GameMap;
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameMap;
}

