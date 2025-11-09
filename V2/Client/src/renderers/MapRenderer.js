class MapRenderer {
    /**
     * @param {PIXI.Application} app
     * @param {Object} options
     * @param {PIXI.Container} [options.stage]
     * @param {number} [options.tileChunkSize]
     * @param {number} [options.zIndex]
     */
    constructor(app, options = {}) {
        this.app = app;
        this.tileChunkSize = options.tileChunkSize || 16;
        this.tileChunks = [];
        this._tileCacheMap = null;
        this._stage = null;

        this.tileContainer = new PIXI.Container();
        this.tileContainer.isPixiContainer = true;
        this.tileContainer.sortableChildren = false;
        this.tileContainer.zIndex = options.zIndex !== undefined ? options.zIndex : 0.5;

        if (options.stage) {
            this.attachToStage(options.stage);
        }
    }

    /**
     * Attach the tile container to a given stage container.
     * @param {PIXI.Container} stage
     */
    attachToStage(stage) {
        if (!stage) return;
        if (this.tileContainer.parent && this.tileContainer.parent !== stage) {
            this.tileContainer.parent.removeChild(this.tileContainer);
        }
        this._stage = stage;
        if (!this.tileContainer.parent) {
            stage.addChild(this.tileContainer);
        }
    }

    /**
     * Render map tiles and handle tile chunk visibility.
     * @param {MapData} mapData
     * @param {{x:number,y:number}|null} camera
     */
    render(mapData, camera = null) {
        if (!mapData || !this.tileContainer) return;

        if (this._tileCacheMap !== mapData || this.tileChunks.length === 0) {
            this.rebuildTileChunks(mapData);
        }

        const cameraX = camera && typeof camera.x === 'number' ? camera.x : 0;
        const cameraY = camera && typeof camera.y === 'number' ? camera.y : 0;

        this.tileContainer.x = -cameraX;
        this.tileContainer.y = -cameraY;

        const screen = this.app && this.app.screen ? this.app.screen : { width: 0, height: 0 };
        const viewWidth = screen.width;
        const viewHeight = screen.height;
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

    /**
     * Rebuild tile chunk cache for the provided map data.
     * @param {MapData} mapData
     */
    rebuildTileChunks(mapData) {
        this.destroyTileChunks();
        this._tileCacheMap = mapData;

        if (!mapData || !Array.isArray(mapData.tiles) || !mapData.tiles.length) {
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

    /**
     * Destroy cached tile chunks and their associated resources.
     */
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

    /**
     * Release sprites from a temporary container back into a pool if provided.
     * @param {PIXI.Container} container
     * @param {Object} pool
     * @private
     */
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

if (typeof module !== 'undefined' && module.exports) {
    module.exports = MapRenderer;
}
