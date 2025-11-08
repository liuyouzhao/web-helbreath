/**
 * GameRenderer - Handles visible-area rendering and character updates
 * 
 * Responsibilities:
 * - Update character positions and states (delta time-based)
 * - Render all characters and shadows
 * - Manage sprite pool cleanup
 * - Track FPS and rendering stats
 */
class GameRenderer {
    constructor(app, mainContainer, shadowContainer, shadowRenderTexture, config) {
        this.app = app;
        this.mainContainer = mainContainer;
        this.shadowContainer = shadowContainer;
        this.shadowRenderTexture = shadowRenderTexture;
        
        // Movement speed constants (pixels per second)
        this.SPEED_RUNNING = config.SPEED_RUNNING || 300;
        this.SPEED_WALKING = config.SPEED_WALKING || 150;
        
        // World configuration
        this.gridSize = config.gridSize || 28;
        this.centerX = config.centerX || 800;
        this.centerY = config.centerY || 600;
        
        // Configure shadow container properties
        this.shadowContainer.tint = 0x000000;  // Pure black shadows
        
        // Camera & map integration
        this.camera = null;
        this.characterLookup = new Map();
        this.dynamicObjects = [];
        this.staticObjects = [];
        this.dynamicIndexById = new Map();
        this.staticIndexById = new Map();
        this.gameScreen = null;
        this._totalGridCells = 0;
        this.setGameScreen(config.gameScreen || null);
        
        // Tile and static object containers (PixiJS)
        this.tileContainer = new PIXI.Container();
        this.tileContainer.isPixiContainer = true;
        this.tileContainer.sortableChildren = false;
        this.tileContainer.zIndex = 0.5;
        this.app.stage.addChild(this.tileContainer);

        this.staticContainer = new PIXI.Container();
        this.staticContainer.isPixiContainer = true;
        this.staticContainer.sortableChildren = false;
        this.staticContainer.zIndex = 0.75;
        this.app.stage.addChild(this.staticContainer);
        
        this.tileChunkSize = 16;
        this.tileChunks = [];
        this._tileCacheMap = null;
        
        // FPS tracking
        this.lastTime = performance.now();
        this.fps = 0;
        this.frameCount = 0;
        this.fpsTime = 0;
    }
    
    /**
     * Update center coordinates (call after resize)
     */
    setCenter(x, y) {
        this.centerX = x;
        this.centerY = y;
    }

    /**
     * Configure the game screen grid (visible area) dimensions.
     * @param {Object|null} gameScreen
     */
    setGameScreen(gameScreen) {
        const normalized = this._normalizeGameScreen(gameScreen);
        const hasChanged = !this.gameScreen ||
            this.gameScreen.gridWidth !== normalized.gridWidth ||
            this.gameScreen.gridHeight !== normalized.gridHeight ||
            this.gameScreen.gridsHorizontal !== normalized.gridsHorizontal ||
            this.gameScreen.gridsVertical !== normalized.gridsVertical ||
            this.gameScreen.width !== normalized.width ||
            this.gameScreen.height !== normalized.height;

        this.gameScreen = normalized;
        if (hasChanged) {
            this._resizeObjectGrids();
        }
    }

    /**
     * Normalize incoming game screen configuration.
     * @param {Object|null} gameScreen
     * @returns {Object}
     * @private
     */
    _normalizeGameScreen(gameScreen) {
        const fallbackGridSize = this.gridSize || 1;
        const gridWidth = (gameScreen && gameScreen.gridWidth) || fallbackGridSize;
        const gridHeight = (gameScreen && gameScreen.gridHeight) || fallbackGridSize;

        const defaultWidth = (gameScreen && gameScreen.width) || (this.app && this.app.screen ? this.app.screen.width : gridWidth);
        const defaultHeight = (gameScreen && gameScreen.height) || (this.app && this.app.screen ? this.app.screen.height : gridHeight);

        const gridsHorizontal = (gameScreen && gameScreen.gridsHorizontal) ||
            Math.max(1, Math.ceil(defaultWidth / gridWidth));
        const gridsVertical = (gameScreen && gameScreen.gridsVertical) ||
            Math.max(1, Math.ceil(defaultHeight / gridHeight));

        const width = gridsHorizontal * gridWidth;
        const height = gridsVertical * gridHeight;

        return Object.freeze({
            width,
            height,
            gridWidth,
            gridHeight,
            gridsHorizontal,
            gridsVertical
        });
    }

    /**
     * Resize internal static/dynamic object buffers in accordance with the
     * current game screen definition.
     * @private
     */
    _resizeObjectGrids() {
        if (!this.gameScreen) {
            this.dynamicObjects = [];
            this.staticObjects = [];
            this._totalGridCells = 0;
            this.dynamicIndexById.clear();
            this.staticIndexById.clear();
            return;
        }

        const totalCells = this.gameScreen.gridsHorizontal * this.gameScreen.gridsVertical;
        if (totalCells === this._totalGridCells &&
            this.dynamicObjects.length === totalCells &&
            this.staticObjects.length === totalCells) {
            // Reset content but keep allocations
            this.dynamicObjects.fill(null);
            this.staticObjects.fill(null);
            this.dynamicIndexById.clear();
            this.staticIndexById.clear();
            return;
        }

        this._totalGridCells = totalCells;
        this.dynamicObjects = new Array(totalCells).fill(null);
        this.staticObjects = new Array(totalCells).fill(null);
        this.dynamicIndexById.clear();
        this.staticIndexById.clear();
    }

    /**
     * Convert grid coordinates to a linear index inside the object arrays.
     * @param {number} gx
     * @param {number} gy
     * @returns {number} - Returns -1 when outside of the visible grid.
     * @private
     */
    _gridIndex(gx, gy) {
        if (!this.gameScreen) return -1;
        if (gx < 0 || gy < 0) return -1;
        if (gx >= this.gameScreen.gridsHorizontal || gy >= this.gameScreen.gridsVertical) {
            return -1;
        }
        return gy * this.gameScreen.gridsHorizontal + gx;
    }

    /**
     * Convert a linear index back to grid coordinates.
     * @param {number} index
     * @returns {{gx:number, gy:number}}
     * @private
     */
    _gridCoords(index) {
        if (!this.gameScreen || index < 0 || index >= this._totalGridCells) {
            return { gx: 0, gy: 0 };
        }
        const gx = index % this.gameScreen.gridsHorizontal;
        const gy = Math.floor(index / this.gameScreen.gridsHorizontal);
        return { gx, gy };
    }
    
    /**
     * Get direction from point A to point B (8-direction system)
     */
    getDirectionToPoint(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = y2 - y1;
        const angle = Math.atan2(dy, dx);
        
        // Convert to 8-direction
        let dir = Math.round((angle + Math.PI) / (Math.PI / 4)) % 8;
        if (dir < 0) dir += 8;
        
        // Map to Helbreath direction system
        const dirMap = [6, 7, 0, 1, 2, 3, 4, 5];
        return dirMap[dir];
    }
    
    /**
     * Get direction from point to center (8-direction system)
     */
    getDirectionToCenter(x, y) {
        const dx = this.centerX - x;
        const dy = this.centerY - y;
        const angle = Math.atan2(dy, dx);
        
        // Convert angle to 8-direction index (0-7)
        let dir = Math.round((angle + Math.PI) / (Math.PI / 4)) % 8;
        if (dir < 0) dir += 8;
        
        // Map to Helbreath direction system
        const dirMap = [6, 7, 0, 1, 2, 3, 4, 5];
        return dirMap[dir];
    }
    
    /**
     * Attach a camera that provides world coordinates (optional)
     * @param {Object} camera - Expecting object with x, y properties
     */
    attachCamera(camera) {
        this.camera = camera || null;
    }
    
    /**
     * Update renderer state using delta objects received from the server.
     * @param {number} deltaTime - Frame delta in milliseconds.
     * @param {Array} deltaObjects - Array containing delta updates from the server.
     * @param {MapData|null} mapData - Optional map data reference.
     */
    update(deltaTime, deltaObjects = [], mapData = null) {
        if (!Array.isArray(deltaObjects)) {
            deltaObjects = [];
        }

        if (deltaObjects.length > 0) {
            this._applyDeltaObjects(deltaObjects);
        }

        for (const charData of this.characterLookup.values()) {
            if (!charData || !charData.visualization) continue;
            charData.visualization.update(deltaTime);
        }

        if (mapData) {
            this._currentMapData = mapData;
        }
    }

    /**
     * Apply delta updates to local dynamic/static buffers.
     * @param {Array} deltaObjects
     * @private
     */
    _applyDeltaObjects(deltaObjects) {
        for (let i = 0; i < deltaObjects.length; i++) {
            const parsed = this._parseDeltaObject(deltaObjects[i]);
            if (!parsed) continue;

            const { id, type, gridX, gridY } = parsed;
            const index = this._gridIndex(gridX, gridY);

            if (type === GameRenderer.OBJECT_TYPE.SPACE) {
                if (id !== null && id !== undefined) {
                    this._removeObjectById(id);
                } else if (index !== -1) {
                    this._removeObjectAtIndex(index);
                }
                continue;
            }

            if (index === -1) {
                continue;
            }

            if (type === GameRenderer.OBJECT_TYPE.CHARACTER) {
                this.dynamicObjects[index] = parsed;
                this._upsertDynamicVisualization(parsed, index);
            } else if (type === GameRenderer.OBJECT_TYPE.ITEM) {
                const itemEntry = this._upsertStaticObject(parsed, index);
                this.staticObjects[index] = itemEntry;
                if (itemEntry && itemEntry.id !== undefined && itemEntry.id !== null) {
                    this.staticIndexById.set(itemEntry.id, index);
                }
            } else {
                this.dynamicObjects[index] = parsed;
            }
        }
    }

    /**
     * Normalize delta object into renderer-friendly structure.
     * @param {*} raw
     * @returns {?Object}
     * @private
     */
    _parseDeltaObject(raw) {
        if (raw === null || raw === undefined) return null;

        if (typeof raw === 'object' && !Array.isArray(raw)) {
            return this._shapeDeltaObject({
                id: raw.id ?? raw.ID ?? raw.uuid ?? null,
                type: raw.type ?? raw.objectType ?? raw.kind ?? GameRenderer.OBJECT_TYPE.SPACE,
                gridX: raw.gridX ?? raw.x ?? 0,
                gridY: raw.gridY ?? raw.y ?? 0,
                dir: raw.dir ?? raw.direction ?? 4,
                appr1: raw.appr1,
                appr2: raw.appr2,
                appr3: raw.appr3,
                appr4: raw.appr4,
                apprColor: raw.apprColor,
                payload: raw
            });
        }

        if (Array.isArray(raw)) {
            const [
                id,
                type = GameRenderer.OBJECT_TYPE.SPACE,
                gridX = 0,
                gridY = 0,
                dir = 4,
                appr1,
                appr2,
                appr3,
                appr4,
                apprColor
            ] = raw;

            return this._shapeDeltaObject({
                id,
                type,
                gridX,
                gridY,
                dir,
                appr1,
                appr2,
                appr3,
                appr4,
                apprColor,
                payload: raw
            });
        }

        if (typeof raw === 'number' || typeof raw === 'bigint') {
            return this._parsePackedDeltaBits(BigInt(raw));
        }

        return null;
    }

    /**
     * Shape a delta object into standard structure.
     * @param {Object} fields
     * @returns {Object}
     * @private
     */
    _shapeDeltaObject(fields) {
        const parsed = {
            id: fields.id !== undefined && fields.id !== null ? Number(fields.id) : null,
            type: Number(fields.type ?? GameRenderer.OBJECT_TYPE.SPACE),
            gridX: Number(fields.gridX ?? 0),
            gridY: Number(fields.gridY ?? 0),
            dir: Number(fields.dir ?? 4),
            raw: fields.payload ?? fields
        };

        parsed.gridX = Math.max(0, Math.min(parsed.gridX, 255));
        parsed.gridY = Math.max(0, Math.min(parsed.gridY, 255));
        parsed.dir = Math.max(0, Math.min(parsed.dir, 7));
        parsed.direction = parsed.dir;

        parsed.gender = typeof fields.gender === 'string' ? fields.gender : (parsed.raw && typeof parsed.raw.gender === 'string' ? parsed.raw.gender : 'male');
        parsed.skin = typeof fields.skin === 'string' ? fields.skin : (parsed.raw && typeof parsed.raw.skin === 'string' ? parsed.raw.skin : 'white');
        parsed.mode = typeof fields.mode === 'string' ? fields.mode : (parsed.raw && typeof parsed.raw.mode === 'string' ? parsed.raw.mode : 'idle');

        parsed.appr1 = this._normalizeAppearance(fields.appr1);
        parsed.appr2 = this._normalizeAppearance(fields.appr2);
        parsed.appr3 = this._normalizeAppearance(fields.appr3);
        parsed.appr4 = this._normalizeAppearance(fields.appr4);

        const colorInfo = this._normalizeAppearanceColor(fields.apprColor);
        parsed.apprColor = colorInfo.value;
        parsed.apprColorBytes = colorInfo.bytes;

        return parsed;
    }

    /**
     * Convert various appearance inputs into a 32-bit unsigned integer.
     * @param {*} value
     * @returns {number}
     * @private
     */
    _normalizeAppearance(value) {
        if (value === null || value === undefined) return 0;
        if (typeof value === 'number') return value >>> 0;
        if (typeof value === 'bigint') return Number(value & 0xFFFFFFFFn);
        if (typeof value === 'string') {
            const parsed = Number(value);
            return Number.isFinite(parsed) ? parsed >>> 0 : 0;
        }
        if (Array.isArray(value)) {
            let result = 0;
            const len = Math.min(4, value.length);
            for (let i = 0; i < len; i++) {
                const byte = Number(value[i]) & 0xFF;
                result |= byte << (i * 8);
            }
            return result >>> 0;
        }
        if (value instanceof Uint8Array) {
            let result = 0;
            const len = Math.min(4, value.length);
            for (let i = 0; i < len; i++) {
                result |= (value[i] & 0xFF) << (i * 8);
            }
            return result >>> 0;
        }
        return 0;
    }

    /**
     * Normalize color appearance array.
     * @param {*} value
     * @param {number} expectedLength
     * @returns {Uint8Array}
     * @private
     */
    _normalizeAppearanceArray(value, expectedLength = 32) {
        const length = Math.max(0, expectedLength);
        const buffer = new Uint8Array(length);

        if (value === null || value === undefined) {
            return buffer;
        }

        if (value instanceof Uint8Array) {
            buffer.set(value.subarray(0, length));
            return buffer;
        }

        if (Array.isArray(value)) {
            const len = Math.min(length, value.length);
            for (let i = 0; i < len; i++) {
                buffer[i] = Number(value[i]) & 0xFF;
            }
            return buffer;
        }

        if (typeof value === 'string') {
            const cleaned = value.replace(/[^0-9a-fA-F]/g, '');
            for (let i = 0; i < length; i++) {
                const start = i * 2;
                if (start + 1 >= cleaned.length) break;
                buffer[i] = parseInt(cleaned.substring(start, start + 2), 16) & 0xFF;
            }
            return buffer;
        }

        if (typeof value === 'number' || typeof value === 'bigint') {
            let numeric = BigInt(value);
            for (let i = 0; i < length; i++) {
                buffer[i] = Number(numeric & 0xFFn);
                numeric >>= 8n;
            }
            return buffer;
        }

        return buffer;
    }

    _normalizeAppearanceColor(value) {
        if (value === null || value === undefined) {
            return { value: 0, bytes: null };
        }

        if (value instanceof Uint8Array) {
            return {
                value: this._uint8ArrayToUint32(value),
                bytes: value
            };
        }

        if (Array.isArray(value)) {
            const bytes = new Uint8Array(4);
            const len = Math.min(4, value.length);
            for (let i = 0; i < len; i++) {
                bytes[i] = Number(value[i]) & 0xFF;
            }
            return {
                value: this._uint8ArrayToUint32(bytes),
                bytes
            };
        }

        if (typeof value === 'number') {
            const numeric = value >>> 0;
            return {
                value: numeric,
                bytes: this._uint32ToUint8Array(numeric)
            };
        }

        if (typeof value === 'bigint') {
            const numeric = Number(value & 0xFFFFFFFFn);
            return {
                value: numeric >>> 0,
                bytes: this._uint32ToUint8Array(numeric >>> 0)
            };
        }

        return { value: 0, bytes: null };
    }

    _uint8ArrayToUint32(array) {
        if (!array || array.length === 0) return 0;
        return (
            ((array[0] ?? 0) & 0xFF) |
            (((array[1] ?? 0) & 0xFF) << 8) |
            (((array[2] ?? 0) & 0xFF) << 16) |
            (((array[3] ?? 0) & 0xFF) << 24)
        ) >>> 0;
    }

    _uint32ToUint8Array(value) {
        const bytes = new Uint8Array(4);
        bytes[0] = value & 0xFF;
        bytes[1] = (value >>> 8) & 0xFF;
        bytes[2] = (value >>> 16) & 0xFF;
        bytes[3] = (value >>> 24) & 0xFF;
        return bytes;
    }

    /**
     * Parse packed bitfield delta object.
     * @param {bigint} packed
     * @returns {?Object}
     * @private
     */
    _parsePackedDeltaBits(packed) {
        const type = Number(this._extractBits(packed, 0, 4));
        const gridX = Number(this._extractBits(packed, 4, 8));
        const gridY = Number(this._extractBits(packed, 12, 8));
        const dir = Number(this._extractBits(packed, 20, 3));
        const appr1 = Number(this._extractBits(packed, 32, 16));
        const appr2 = Number(this._extractBits(packed, 48, 16));
        const appr3 = Number(this._extractBits(packed, 64, 16));
        const appr4 = Number(this._extractBits(packed, 80, 16));
        const apprColorBits = this._extractBits(packed, 96, 32);
        const colorInfo = this._normalizeAppearanceColor(apprColorBits);
        const id = Number(this._extractBits(packed, 128, 32));

        return this._shapeDeltaObject({
            id,
            type,
            gridX,
            gridY,
            dir,
            appr1,
            appr2,
            appr3,
            appr4,
            apprColor: colorInfo.bytes || colorInfo.value,
            payload: packed
        });
    }

    /**
     * Extract a bitfield from a packed bigint value.
     * @param {bigint} value
     * @param {number} start
     * @param {number} length
     * @returns {bigint}
     * @private
     */
    _extractBits(value, start, length) {
        if (length <= 0) return 0n;
        const mask = (1n << BigInt(length)) - 1n;
        return (value >> BigInt(start)) & mask;
    }

    /**
     * Insert or update dynamic character entry from delta.
     * @param {Object} parsed
     * @param {number} index
     * @returns {Object}
     * @private
     */
    _upsertDynamicVisualization(parsed, index) {
        if (parsed.id === null || parsed.id === undefined) {
            return;
        }

        const now = performance.now();
        let state = this.characterLookup.get(parsed.id);

        if (!state) {
            const visualization = this._createVisualizationForDelta(parsed);
            state = {
                visualization,
                currentMode: parsed.mode || 'idle',
                gridIndex: index,
                lastUpdateTime: now,
                delta: parsed
            };
            this.characterLookup.set(parsed.id, state);
        } else {
            state.lastUpdateTime = now;
            state.gridIndex = index;
            state.delta = parsed;
            const newMode = parsed.mode || 'idle';
            if (state.visualization && typeof state.visualization.setMode === 'function') {
                if (state.currentMode !== newMode) {
                    state.visualization.setMode(newMode, parsed.appr2 || 0);
                    state.currentMode = newMode;
                }
            }
        }

        const prevIndex = this.dynamicIndexById.has(parsed.id) ? this.dynamicIndexById.get(parsed.id) : null;
        if (prevIndex !== null && prevIndex !== undefined && prevIndex !== index) {
            if (prevIndex >= 0 && prevIndex < this.dynamicObjects.length) {
                this.dynamicObjects[prevIndex] = null;
            }
        }

        this.dynamicIndexById.set(parsed.id, index);
    }

    /**
     * Ensure we have a visualization instance compatible with the renderer.
     * @param {Object} parsed
     * @returns {Object}
     * @private
     */
    _createVisualizationForDelta(parsed) {
        if (typeof CharacterVisualization === 'function') {
            const visualization = new CharacterVisualization();
            if (typeof visualization.setMode === 'function') {
                visualization.setMode(parsed.mode || 'idle', parsed.appr2 || 0);
            }
            return visualization;
        }

        return {
            update: () => ({ cycleComplete: false }),
            setMode: () => {},
            render: () => {}
        };
    }

    /**
     * Upsert a static object entry.
     * @param {Object} parsed
     * @param {number} index
     * @returns {Object}
     * @private
     */
    _upsertStaticObject(parsed, index) {
        const now = performance.now();
        const entry = {
            id: parsed.id,
            type: parsed.type,
            gridIndex: index,
            gridX: parsed.gridX,
            gridY: parsed.gridY,
            dir: parsed.dir,
            appr1: parsed.appr1,
            appr2: parsed.appr2,
            appr3: parsed.appr3,
            appr4: parsed.appr4,
            apprColor: parsed.apprColor,
            raw: parsed.raw,
            lastUpdateTime: now
        };

        entry.delta = parsed;

        const prevIndex = this.staticIndexById.has(parsed.id) ? this.staticIndexById.get(parsed.id) : null;
        if (prevIndex !== null && prevIndex !== undefined && prevIndex !== index) {
            if (prevIndex >= 0 && prevIndex < this.staticObjects.length) {
                this.staticObjects[prevIndex] = null;
            }
        }

        return entry;
    }

    /**
     * Remove object by id from both dynamic and static buffers.
     * @param {number} id
     * @private
     */
    _removeObjectById(id) {
        this._removeDynamicById(id);
        this._removeStaticById(id);
    }

    /**
     * Remove dynamic object by id.
     * @param {number} id
     * @private
     */
    _removeDynamicById(id) {
        if (!this.dynamicIndexById.has(id)) return;
        const index = this.dynamicIndexById.get(id);
        this.dynamicIndexById.delete(id);

        if (index >= 0 && index < this.dynamicObjects.length) {
            this.dynamicObjects[index] = null;
        }

        this.characterLookup.delete(id);
    }

    /**
     * Remove static object by id.
     * @param {number} id
     * @private
     */
    _removeStaticById(id) {
        if (!this.staticIndexById.has(id)) return;
        const index = this.staticIndexById.get(id);
        this.staticIndexById.delete(id);

        if (index >= 0 && index < this.staticObjects.length) {
            this.staticObjects[index] = null;
        }
    }

    /**
     * Clear objects stored at a specific grid index.
     * @param {number} index
     * @private
     */
    _removeObjectAtIndex(index) {
        if (index < 0 || index >= this._totalGridCells) return;

        const dynEntry = this.dynamicObjects[index];
        if (dynEntry && dynEntry.id !== undefined && dynEntry.id !== null) {
            this.dynamicIndexById.delete(dynEntry.id);
            this.characterLookup.delete(dynEntry.id);
        }
        this.dynamicObjects[index] = null;

        const staticEntry = this.staticObjects[index];
        if (staticEntry && staticEntry.id !== undefined && staticEntry.id !== null) {
            this.staticIndexById.delete(staticEntry.id);
        }
        this.staticObjects[index] = null;
    }
    
    /**
     * Render the map (tiles, static objects, dynamic characters) and shadows
     * @param {MapData} mapData - Map data containing tiles and occupancy info
     * @returns {Object} Stats object with { fps, frameCount, fpsTime }
     */
    render(mapData) {
        this.clearContainer(this.staticContainer, window.PIXI_SPRITE_POOL);
        this.clearContainer(this.mainContainer, window.PIXI_SPRITE_POOL);
        this.clearContainer(this.shadowContainer, window.PIXI_SHADOW_SPRITE_POOL);
        
        // Disable z-index sorting for maximum performance
        this.mainContainer.sortableChildren = false;
        
        const renderedCharacters = new Set();
        
        if (this.camera) {
            const offsetX = -this.camera.x;
            const offsetY = -this.camera.y;
            if (this.tileContainer) {
                this.tileContainer.x = offsetX;
                this.tileContainer.y = offsetY;
            }
            if (this.staticContainer) {
                this.staticContainer.x = offsetX;
                this.staticContainer.y = offsetY;
            }
            if (this.mainContainer) {
                this.mainContainer.x = offsetX;
                this.mainContainer.y = offsetY;
            }
            if (this.shadowContainer) {
                this.shadowContainer.x = offsetX;
                this.shadowContainer.y = offsetY;
            }
        } else {
            if (this.tileContainer) {
                this.tileContainer.x = 0;
                this.tileContainer.y = 0;
            }
            if (this.staticContainer) {
                this.staticContainer.x = 0;
                this.staticContainer.y = 0;
            }
            if (this.mainContainer) {
                this.mainContainer.x = 0;
                this.mainContainer.y = 0;
            }
            if (this.shadowContainer) {
                this.shadowContainer.x = 0;
                this.shadowContainer.y = 0;
            }
        }
        
        if (mapData) {
            const cameraX = this.camera ? this.camera.x : 0;
            const cameraY = this.camera ? this.camera.y : 0;
            const viewWidth = this.app.screen.width;
            const viewHeight = this.app.screen.height;
            const { startX, startY, endX, endY } = mapData.getVisibleTileRange(cameraX, cameraY, viewWidth, viewHeight);
            const tileWidth = mapData.tileWidth;
            const tileHeight = mapData.tileHeight;

            this.renderTiles(mapData, startX, startY, endX, endY, tileWidth, tileHeight);
            this.renderShadowLayer();
            this.renderStaticObjects(mapData, startX, startY, endX, endY, tileWidth, tileHeight);
            this.renderDynamicObjects(renderedCharacters);
            this.renderShadowLayer();
        }
        
        // Update FPS tracking
        const now = performance.now();
        const deltaTime = now - this.lastTime;
        this.lastTime = now;
        
        this.frameCount++;
        this.fpsTime += deltaTime;
        
        // Calculate FPS if one second has passed
        let fpsUpdated = false;
        if (this.fpsTime >= 1000) {
            this.fps = Math.round(this.frameCount * 1000 / this.fpsTime);
            this.frameCount = 0;
            this.fpsTime = 0;
            fpsUpdated = true;
        }
        
        return {
            fps: this.fps,
            frameCount: this.frameCount,
            fpsTime: this.fpsTime,
            fpsUpdated: fpsUpdated
        };
    }

    renderTiles(mapData, startX, startY, endX, endY, tileWidth, tileHeight) {
        if (!mapData || !this.tileContainer) return;

        if (this._tileCacheMap !== mapData || this.tileChunks.length === 0) {
            this.rebuildTileChunks(mapData);
        }

        const cameraX = this.camera ? this.camera.x : 0;
        const cameraY = this.camera ? this.camera.y : 0;
        const viewWidth = this.app.screen.width;
        const viewHeight = this.app.screen.height;
        const viewRight = cameraX + viewWidth;
        const viewBottom = cameraY + viewHeight;

        for (let i = 0; i < this.tileChunks.length; i++) {
            const chunk = this.tileChunks[i];
            if (!chunk || !chunk.sprite) continue;
            const bounds = chunk.bounds;
            const visible = !(
                bounds.x > viewRight ||
                bounds.x + bounds.width < cameraX ||
                bounds.y > viewBottom ||
                bounds.y + bounds.height < cameraY
            );
            chunk.sprite.visible = visible;
        }
    }

    renderStaticObjects(mapData, startX, startY, endX, endY, tileWidth, tileHeight) {
        if (!this.staticContainer || !this.gameScreen) return;

        const { gridWidth, gridHeight } = this.gameScreen;
        const cameraX = this.camera ? this.camera.x : 0;
        const cameraY = this.camera ? this.camera.y : 0;

        for (let index = 0; index < this.staticObjects.length; index++) {
            const entry = this.staticObjects[index];
            if (!entry) continue;
            if (entry.id !== undefined && entry.id !== null && entry.id < 0) continue;

            const { gx, gy } = this._gridCoords(index);
            const worldX = cameraX + gx * gridWidth + gridWidth * 0.5;
            const worldY = cameraY + gy * gridHeight + gridHeight * 0.5;

            if (entry.sprite && typeof entry.sprite.draw === 'function') {
                entry.sprite.draw(this.staticContainer, worldX, worldY, entry.frame || 0);
            }
        }
    }

    renderDynamicObjects(renderedCharacters) {
        if (!this.mainContainer || !this.gameScreen) return;

        const { gridWidth, gridHeight } = this.gameScreen;
        const cameraX = this.camera ? this.camera.x : 0;
        const cameraY = this.camera ? this.camera.y : 0;

        for (let index = 0; index < this.dynamicObjects.length; index++) {
            const dynamicEntry = this.dynamicObjects[index];
            if (!dynamicEntry) continue;

            const visualState = dynamicEntry.id !== undefined && dynamicEntry.id !== null
                ? this.characterLookup.get(dynamicEntry.id)
                : null;
            if (!visualState || !visualState.visualization) continue;

            const objectId = dynamicEntry.id;
            if (objectId !== undefined && objectId !== null && renderedCharacters.has(objectId)) {
                continue;
            }

            const { gx, gy } = this._gridCoords(index);
            const worldX = cameraX + gx * gridWidth + gridWidth * 0.5;
            const worldY = cameraY + gy * gridHeight + gridHeight * 0.5;

            dynamicEntry.direction = dynamicEntry.dir ?? dynamicEntry.direction ?? 4;
            dynamicEntry.worldX = worldX;
            dynamicEntry.worldY = worldY;

            if (objectId !== undefined && objectId !== null) {
                renderedCharacters.add(objectId);
            }

            if (typeof visualState.visualization.render === 'function') {
                visualState.visualization.render(this.mainContainer, worldX, worldY, dynamicEntry);
            }
        }
    }

    renderShadowLayer() {
        this.app.renderer.render({
            container: this.shadowContainer,
            target: this.shadowRenderTexture,
            clear: true
        });
    }

    clearContainer(container, pool) {
        if (!container) return;
        if (!pool) {
            container.removeChildren();
            return;
        }
        const children = container.children;
        for (let i = children.length - 1; i >= 0; i--) {
            const child = children[i];
            if (child instanceof PIXI.Sprite) {
                pool.release(child);
            }
        }
        container.removeChildren();
    }

    rebuildTileChunks(mapData) {
        this.destroyTileChunks();
        this._tileCacheMap = mapData;

        if (!mapData || !mapData.tiles.length) {
            return;
        }

        const tileWidth = mapData.tileWidth || 1;
        const tileHeight = mapData.tileHeight || 1;
        const chunkSize = this.tileChunkSize;
        const chunkCountX = Math.ceil(mapData.width / chunkSize);
        const chunkCountY = Math.ceil(mapData.height / chunkSize);

        for (let chunkY = 0; chunkY < chunkCountY; chunkY++) {
            for (let chunkX = 0; chunkX < chunkCountX; chunkX++) {
                const startTileX = chunkX * chunkSize;
                const startTileY = chunkY * chunkSize;
                const tilesInX = Math.min(chunkSize, mapData.width - startTileX);
                const tilesInY = Math.min(chunkSize, mapData.height - startTileY);

                const pixelWidth = tilesInX * tileWidth;
                const pixelHeight = tilesInY * tileHeight;

                const chunkContainer = new PIXI.Container();
                chunkContainer.isPixiContainer = true;
                const gridGraphics = new PIXI.Graphics();
                gridGraphics.lineStyle(1, 0xff00ff, 0.9);

                for (let y = 0; y < tilesInY; y++) {
                    const row = mapData.tiles[startTileY + y];
                    if (!row) continue;
                    for (let x = 0; x < tilesInX; x++) {
                        const tile = row[startTileX + x];
                        if (!tile || !tile.sprite) continue;
                        const localX = x * tileWidth;
                        const localY = y * tileHeight;
                        tile.sprite.draw(chunkContainer, localX, localY, tile.frame || 0);
                        gridGraphics.drawRect(localX + 0.5, localY + 0.5, tileWidth - 1, tileHeight - 1);
                    }
                }

                chunkContainer.addChild(gridGraphics);

                const renderTexture = PIXI.RenderTexture.create({
                    width: Math.max(1, pixelWidth),
                    height: Math.max(1, pixelHeight)
                });

                this.app.renderer.render({
                    container: chunkContainer,
                    target: renderTexture,
                    clear: true
                });

                this.releaseContainerSprites(chunkContainer, window.PIXI_SPRITE_POOL);
                chunkContainer.destroy({ children: false });

                const sprite = new PIXI.Sprite(renderTexture);
                sprite.x = startTileX * tileWidth;
                sprite.y = startTileY * tileHeight;
                sprite.zIndex = 0;
                sprite.visible = true;
                this.tileContainer.addChild(sprite);

                this.tileChunks.push({
                    sprite,
                    texture: renderTexture,
                    bounds: {
                        x: sprite.x,
                        y: sprite.y,
                        width: pixelWidth,
                        height: pixelHeight
                    }
                });
            }
        }
    }

    destroyTileChunks() {
        if (!this.tileChunks) {
            this.tileChunks = [];
            return;
        }

        for (let i = 0; i < this.tileChunks.length; i++) {
            const chunk = this.tileChunks[i];
            if (!chunk) continue;
            if (chunk.sprite) {
                if (chunk.sprite.parent) {
                    chunk.sprite.parent.removeChild(chunk.sprite);
                }
                chunk.sprite.destroy({ children: true, texture: false, baseTexture: false });
            }
            if (chunk.texture) {
                chunk.texture.destroy(true);
            }
        }

        this.tileChunks = [];
        if (this.tileContainer) {
            this.tileContainer.removeChildren();
        }
        this._tileCacheMap = null;
    }

    releaseContainerSprites(container, pool) {
        if (!container) return;
        const children = container.children.slice();
        for (let i = 0; i < children.length; i++) {
            const child = children[i];
            container.removeChild(child);
            if (child instanceof PIXI.Sprite) {
                if (pool) {
                    pool.release(child);
                }
            } else if (child instanceof PIXI.Graphics) {
                child.destroy(true);
            } else if (typeof child.destroy === 'function') {
                child.destroy({ children: true });
            }
        }
    }
}

GameRenderer.OBJECT_TYPE = Object.freeze({
    SPACE: 0,
    CHARACTER: 1,
    ITEM: 2
});

if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameRenderer;
}

