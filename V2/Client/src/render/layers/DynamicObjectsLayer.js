class DynamicObjectsLayer {
    constructor(app, mainContainer, shadowContainer, shadowRenderTexture, camera) {
        this.app = app;
        this.mainContainer = mainContainer;
        this.shadowContainer = shadowContainer;
        this.shadowRenderTexture = shadowRenderTexture;
        this.shadowContainer.tint = 0x000000;
        this.renderer = new CharacterDrawer();
        this.camera = camera;
    }

    begin() {
        this.clearContainer(this.mainContainer, window.PIXI_SPRITE_POOL);
        this.clearContainer(this.shadowContainer, window.PIXI_SHADOW_SPRITE_POOL);
    }

    render(dynamicObject) {
        if (!dynamicObject) return;
        const { screenX, screenY } = this.resolveScreenPosition(dynamicObject);
        this.renderer.render(this.mainContainer, this.shadowContainer, screenX, screenY, dynamicObject);
    }

    end() {
        this.renderShadowLayer();
    }

    /**
     * Deprecated function. Test only!
     * @param {*} dynamicObjects 
     */
    renderDynamicObjects(dynamicObjects) {
        const viewGridRect = this.getCameraViewGridRect();
        const stride = this.getGridStride();
        const gridLeft = viewGridRect.x;
        const gridTop = viewGridRect.y;
        const gridNumX = this.camera.gridNumX;
        const gridNumY = this.camera.gridNumY;
        const gridRight = Math.min(gridNumX, gridLeft + viewGridRect.w + 1);
        const gridBottom = Math.min(gridNumY, gridTop + viewGridRect.h + 1);
        
        this.begin();
        for (let gridY = gridTop; gridY <= gridBottom; gridY++) {
            const rowOffset = gridY * stride;
            for (let gridX = gridLeft; gridX <= gridRight; gridX++) {
                const index = rowOffset + gridX;
                const obj = dynamicObjects[index];
                this.render(obj);
            }
        }
        this.end();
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
    getCameraViewGridRect() {
        return this.camera ? this.camera.getGridRect() : null;
    }
    resolveScreenPosition(obj) {
        const viewRect = this.camera.viewPixelRect;
        const screen = this.app && this.app.screen ? this.app.screen : { width: 0, height: 0 };
        const canvasCenterX = screen.width * 0.5;
        const canvasCenterY = screen.height * 0.5;

        const viewportWidth = this.camera.viewportWidth || (viewRect ? viewRect.w : 0);
        const viewportHeight = this.camera.viewportHeight || (viewRect ? viewRect.h : 0);

        const viewportCenterX = viewRect ? viewRect.x1 + (viewRect.w * 0.5) : (this.camera.x + viewportWidth * 0.5);
        const viewportCenterY = viewRect ? viewRect.y1 + (viewRect.h * 0.5) : (this.camera.y + viewportHeight * 0.5);

        const worldX = obj.offlineX;
        const worldY = obj.offlineY;
        return {
            screenX: worldX - viewportCenterX + canvasCenterX,
            screenY: worldY - viewportCenterY + canvasCenterY
        };
    }
    getGridStride() {
        return this.camera.gridNumX;
    }
}
if (typeof window !== 'undefined') {
    window.DynamicObjectsLayer = DynamicObjectsLayer;
    window.DynamicObjectsRenderer = DynamicObjectsLayer;
}
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DynamicObjectsLayer;
    module.exports.DynamicObjectsLayer = DynamicObjectsLayer;
    module.exports.DynamicObjectsRenderer = DynamicObjectsLayer;
}


