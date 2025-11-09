const GameVisibleObjectManager = require("../systems/GameVisibleObjectManager");
const MapRenderer = require("./MapRenderer");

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
        this.gameVisibleObjectManager = new GameVisibleObjectManager();
        this.mapRenderer = new MapRenderer(this.app, {
            stage: this.app.stage,
            tileChunkSize: config.tileChunkSize || 16,
            zIndex: 0.5
        });
        this.gameScreen = null;
        this.setGameScreen(config.gameScreen || null);
        
        // Static object container (PixiJS)
        this.staticContainer = new PIXI.Container();
        this.staticContainer.isPixiContainer = true;
        this.staticContainer.sortableChildren = false;
        this.staticContainer.zIndex = 0.75;
        this.app.stage.addChild(this.staticContainer);
    }

    resetGameScreen(gameScreen) {
        // Normalize incoming game screen configuration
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

        const normalized = Object.freeze({
            width,
            height,
            gridWidth,
            gridHeight,
            gridsHorizontal,
            gridsVertical
        });

        const hasChanged = !this.gameScreen ||
            this.gameScreen.gridWidth !== normalized.gridWidth ||
            this.gameScreen.gridHeight !== normalized.gridHeight ||
            this.gameScreen.gridsHorizontal !== normalized.gridsHorizontal ||
            this.gameScreen.gridsVertical !== normalized.gridsVertical ||
            this.gameScreen.width !== normalized.width ||
            this.gameScreen.height !== normalized.height;

        this.gameScreen = normalized;
        if (hasChanged) {
            this.dynamicObjects = [];
            this.staticObjects = [];
            this.characterLookup.clear();
            if (this.mapRenderer) {
                this.mapRenderer.destroyTileChunks();
            }
        }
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
    update(deltaTime, deltaObjects) {
        this.gameVisibleObjectManager.apply(deltaObjects);
    }

    render(mapData) {
        this.clearContainer(this.staticContainer, window.PIXI_SPRITE_POOL);
        this.clearContainer(this.mainContainer, window.PIXI_SPRITE_POOL);
        this.clearContainer(this.shadowContainer, window.PIXI_SHADOW_SPRITE_POOL);
        
        this.mapRenderer.render(mapData, this.camera);
        this.renderDynamicObjects();
        this.renderShadowLayer();
    }

    renderDynamicObjects() {
        const dynamicObjects = this.gameVisibleObjectManager.getDynamicObjects();
        dynamicObjects.forEach(obj => {
            obj.visualization.render();
        });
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
}

GameRenderer.OBJECT_TYPE = Object.freeze({
    SPACE: 0,
    CHARACTER: 1,
    ITEM: 2
});

if (typeof module !== 'undefined' && module.exports) {
    module.exports = GameRenderer;
}

