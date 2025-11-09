class WorldSystem {

    constructor(deps = {}) {
        const GameVisibleObjectManager = require("./GameVisibleObjectManager");
        try {
            const MapData = require("./MapData");
            // eslint-disable-next-line no-unused-vars
            this._MapDataCtor = MapData;
        } catch (e) {
            this._MapDataCtor = null;
        }

        this.gameVisibleObjectManager = deps.gameVisibleObjectManager || new GameVisibleObjectManager();
        this.mapData = deps.mapData || null;
        this.effectSystem = deps.effectSystem || null;
    }


    update(frameTime, deltaArray) {
        this.gameVisibleObjectManager.apply(deltaArray);
        this.gameVisibleObjectManager.stepAll(frameTime);
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = WorldSystem;
}

