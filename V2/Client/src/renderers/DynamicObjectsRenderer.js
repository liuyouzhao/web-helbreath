/**
 * ObjectRenderer - Handles visible-area rendering and character updates
 * 
 * Responsibilities:
 * - Update character positions and states (delta time-based)
 * - Render all characters and shadows
 * - Manage sprite pool cleanup
 * - Track FPS and rendering stats
 */
class DynamicObjectsRenderer {
    constructor(app, mainContainer, shadowContainer, shadowRenderTexture) {
        this.app = app;
        this.mainContainer = mainContainer;
        this.shadowContainer = shadowContainer;
        this.shadowRenderTexture = shadowRenderTexture;
        this.shadowContainer.tint = 0x000000;  // Pure black shadows
        this.renderer = new CharacterRenderer();
    }


    render(dynamicObjects) {
        this.clearContainer(this.mainContainer, window.PIXI_SPRITE_POOL);
        this.clearContainer(this.shadowContainer, window.PIXI_SHADOW_SPRITE_POOL);
        
        this.renderDynamicObjects(dynamicObjects);
        this.renderShadowLayer();
    }

    renderDynamicObjects(dynamicObjects) {
        dynamicObjects.forEach(obj => {
            this.renderer.render(this.mainContainer, obj.offlineX, obj.offlineY, obj);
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

if (typeof module !== 'undefined' && module.exports) {
    module.exports = DynamicObjectsRenderer;
}
