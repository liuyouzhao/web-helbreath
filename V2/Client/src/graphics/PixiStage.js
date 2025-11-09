/**
 * PixiJS Stage Manager
 * Initializes the PixiJS application and core rendering layers used by the game.
 */

class PixiStage {
    /**
     * @param {Object} options - PixiJS initialization options
     * @param {number} [options.width=1024] - Logical width of the render surface
     * @param {number} [options.height=768] - Logical height of the render surface
     * @param {number} [options.backgroundColor=0x000000] - Stage background color
     * @param {boolean} [options.antialias=false] - Antialias configuration
     * @param {number} [options.resolution=window.devicePixelRatio||1] - Rendering resolution
     * @param {boolean} [options.autoDensity=true] - Auto density flag
     * @param {number} [options.shadowAlpha=0.5] - Alpha applied to the shadow sprite
     */
    constructor(options = {}) {
        const defaultOptions = {
            width: 1024,
            height: 768,
            backgroundColor: 0x000000,
            antialias: false,
            resolution: (typeof window !== 'undefined' && window.devicePixelRatio) || 1,
            autoDensity: true,
            shadowAlpha: 0.5
        };

        this.options = { ...defaultOptions, ...options };

        this.app = null;

        this.tileContainer = null;
        this.staticContainer = null;
        this.shadowContainer = null;
        this.shadowSprite = null;
        this.shadowRenderTexture = null;
        this.dynamicContainer = null;

        this._initialized = false;
    }

    /**
     * Initialize the PixiJS application and rendering layers.
     * @param {HTMLElement} [mountElement] - Optional DOM element to append the canvas to.
     */
    async initialize(mountElement) {
        if (this._initialized) {
            return;
        }

        if (typeof PIXI === 'undefined') {
            throw new Error('PIXI is not available in the global scope.');
        }

        this.app = new PIXI.Application();
        await this.app.init({
            width: this.options.width,
            height: this.options.height,
            backgroundColor: this.options.backgroundColor,
            antialias: this.options.antialias,
            resolution: this.options.resolution,
            autoDensity: this.options.autoDensity
        });

        this.app.stage.sortableChildren = true;

        if (mountElement) {
            mountElement.appendChild(this.app.canvas);
        }

        this._createShadowResources();
        this._createStageContainers();

        this._initialized = true;
    }

    /**
     * Resize the shadow render texture when the renderer size changes.
     * Should be called after every resize of the PixiJS renderer.
     */
    resizeShadowTexture() {
        if (!this.app || !this.shadowRenderTexture) {
            return;
        }

        const { width, height } = this.app.screen;
        this.shadowRenderTexture.resize(width, height);
    }

    /**
     * Internal helper to create the shadow render texture and sprite.
     * Mirrors the behavior used in the test harness (`test-characters-random-meeting.html`).
     * @private
     */
    _createShadowResources() {
        this.shadowRenderTexture = PIXI.RenderTexture.create({
            width: this.app.screen.width,
            height: this.app.screen.height
        });

        this.shadowContainer = new PIXI.Container();
        this.shadowContainer.isPixiContainer = true;

        this.shadowSprite = new PIXI.Sprite(this.shadowRenderTexture);
        this.shadowSprite.alpha = this.options.shadowAlpha;
        this.shadowSprite.zIndex = 2;
        this.app.stage.addChild(this.shadowSprite);

        if (typeof window !== 'undefined') {
            window.PIXI_SHADOW_CONTAINER = this.shadowContainer;
        }
    }

    /**
     * Internal helper to create and register the primary render containers.
     * @private
     */
    _createStageContainers() {
        this.tileContainer = new PIXI.Container();
        this.tileContainer.isPixiContainer = true;
        this.tileContainer.zIndex = 0;
        this.app.stage.addChild(this.tileContainer);

        this.staticContainer = new PIXI.Container();
        this.staticContainer.isPixiContainer = true;
        this.staticContainer.zIndex = 1;
        this.app.stage.addChild(this.staticContainer);

        // Shadow container is rendered off-screen, sprite already added in _createShadowResources

        this.dynamicContainer = new PIXI.Container();
        this.dynamicContainer.isPixiContainer = true;
        this.dynamicContainer.zIndex = 3;
        this.app.stage.addChild(this.dynamicContainer);
    }
}

// Export for module environments
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PixiStage;
}

// Attach to window for browser usage
if (typeof window !== 'undefined') {
    window.PixiStage = PixiStage;
}


