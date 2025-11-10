const EventEmitter = require('events');
const CharacterRandomGenerator = require('./CharacterRandomGenerator');

class MockWorld extends EventEmitter {
    constructor(options = {}) {
        super();
        this.gridSize = options.gridSize || 32;
        this.gridNumX = options.gridNumX || 512;
        this.gridNumY = options.gridNumY || 512;
        this.behaviorInterval = options.behaviorInterval || 1200;
        this.grid = new Array(this.gridNumX * this.gridNumY).fill(0);
        this.entities = new Map();
        this.dynamicIdCounter = 65536;
        this.random = Math.random;
        this.characterGenerator = new CharacterRandomGenerator();

        this.locationAccumulator = 0;
        this.movementInterval = null;
        this.behaviorTimer = null;
    }

    start() {
        if (this.movementInterval || this.behaviorTimer) return;
        let lastTick = Date.now();
        this.movementInterval = setInterval(() => {
            const now = Date.now();
            const delta = now - lastTick;
            lastTick = now;
            this._updateMovement(delta);
        }, 1000 / 30);

        this.behaviorTimer = setInterval(() => {
            this._randomBehavior();
        }, this.behaviorInterval);
    }

    stop() {
        if (this.movementInterval) {
            clearInterval(this.movementInterval);
            this.movementInterval = null;
        }
        if (this.behaviorTimer) {
            clearInterval(this.behaviorTimer);
            this.behaviorTimer = null;
        }
    }

    spawn(count, centerGX = Math.floor(this.gridNumX / 2), centerGY = Math.floor(this.gridNumY / 2), radiusX = 40, radiusY = 24) {
        const deltas = [];
        for (let i = 0; i < count; i++) {
            const gridX = Math.max(0, Math.min(this.gridNumX - 1, centerGX + Math.floor((this.random() * 2 - 1) * radiusX)));
            const gridY = Math.max(0, Math.min(this.gridNumY - 1, centerGY + Math.floor((this.random() * 2 - 1) * radiusY)));
            const index = gridY * this.gridNumX + gridX;
            if (this.grid[index]) {
                continue;
            }
            const config = this.characterGenerator.generateRandomCharacter({ fullEquipment: true });
            const character = this.characterGenerator.createCharacterFromConfig(`NPC_${gridX}_${gridY}_${Date.now()}_${i}`, config);
            const payload = this._buildInsertPayload(character, gridX, gridY);
            const id = this.dynamicIdCounter++;
            // Convert Uint8Array to Array for JSON serialization (same as getSnapshot)
            deltas.push({ id, op: 'i0', value: Array.from(payload) });
            this.entities.set(id, {
                id,
                gridX,
                gridY,
                direction: 4,
                pose: 0,
                speed: 0,
                speedMultiplier: 0,
                offlineX: (gridX + 0.5) * this.gridSize,
                offlineY: (gridY + 0.5) * this.gridSize,
                gender: character.gender === 'female' ? 'f' : 'm',
                skin: character.skin === 'yellow' ? 'y' : (character.skin === 'black' ? 'b' : 'w'),
                appr1: character.appr1 >>> 0,
                appr2: character.appr2 >>> 0,
                appr3: character.appr3 >>> 0,
                appr4: character.appr4 >>> 0,
                apprColor: character.apprColor >>> 0
            });
            this.grid[index] = id;
        }
        if (deltas.length) {
            this.emit('delta', deltas);
        }
    }

    clear() {
        const deltas = [];
        for (const entity of this.entities.values()) {
            deltas.push({ id: entity.id, op: 'r0', value: 0 });
        }
        if (deltas.length) {
            this.emit('delta', deltas);
        }
        this.entities.clear();
        this.grid.fill(0);
        this.dynamicIdCounter = 65536;
    }

    getSnapshot() {
        const snapshot = [];
        for (const entity of this.entities.values()) {
            // Build payload directly from entity data to ensure all values are preserved
            const payload = new Uint8Array(21);
            payload[0] = (entity.gridX >> 8) & 0xFF;
            payload[1] = entity.gridX & 0xFF;
            payload[2] = (entity.gridY >> 8) & 0xFF;
            payload[3] = entity.gridY & 0xFF;
            payload[4] = entity.gender.charCodeAt(0);
            payload[5] = entity.skin.charCodeAt(0);
            payload[6] = (entity.appr1 >> 8) & 0xFF;
            payload[7] = entity.appr1 & 0xFF;
            payload[8] = (entity.appr2 >> 8) & 0xFF;
            payload[9] = entity.appr2 & 0xFF;
            payload[10] = (entity.appr3 >> 8) & 0xFF;
            payload[11] = entity.appr3 & 0xFF;
            payload[12] = (entity.appr4 >> 8) & 0xFF;
            payload[13] = entity.appr4 & 0xFF;
            payload[14] = (entity.apprColor >>> 24) & 0xFF;
            payload[15] = (entity.apprColor >>> 16) & 0xFF;
            payload[16] = (entity.apprColor >>> 8) & 0xFF;
            payload[17] = entity.apprColor & 0xFF;
            payload[18] = entity.direction & 0xFF;
            payload[19] = entity.pose & 0xFF;
            payload[20] = entity.speed & 0xFF;
            snapshot.push({ id: entity.id, op: 'i0', value: Array.from(payload) });
        }
        return snapshot;
    }

    _buildInsertPayload(character, gridX, gridY) {
        const payload = new Uint8Array(21);
        payload[0] = (gridX >> 8) & 0xFF;
        payload[1] = gridX & 0xFF;
        payload[2] = (gridY >> 8) & 0xFF;
        payload[3] = gridY & 0xFF;
        const genderChar = character.gender === 'female' ? 'f' : 'm';
        const skinChar = character.skin === 'yellow' ? 'y' : (character.skin === 'black' ? 'b' : 'w');
        payload[4] = genderChar.charCodeAt(0);
        payload[5] = skinChar.charCodeAt(0);
        payload[6] = (character.appr1 >> 8) & 0xFF;
        payload[7] = character.appr1 & 0xFF;
        payload[8] = (character.appr2 >> 8) & 0xFF;
        payload[9] = character.appr2 & 0xFF;
        payload[10] = (character.appr3 >> 8) & 0xFF;
        payload[11] = character.appr3 & 0xFF;
        payload[12] = (character.appr4 >> 8) & 0xFF;
        payload[13] = character.appr4 & 0xFF;
        payload[14] = (character.apprColor >>> 24) & 0xFF;
        payload[15] = (character.apprColor >>> 16) & 0xFF;
        payload[16] = (character.apprColor >>> 8) & 0xFF;
        payload[17] = character.apprColor & 0xFF;
        payload[18] = 4;
        payload[19] = 0;
        payload[20] = 0;
        return payload;
    }

    _randomBehavior() {
        if (this.entities.size === 0) return;
        const sampleSize = Math.max(1, Math.floor(this.entities.size * 0.25));
        const entries = Array.from(this.entities.values());
        const deltas = [];
        for (let i = 0; i < sampleSize; i++) {
            const entity = entries[Math.floor(this.random() * entries.length)];
            if (!entity) continue;
            const newDirection = Math.floor(this.random() * 8);
            if (newDirection !== entity.direction) {
                entity.direction = newDirection;
                deltas.push({ id: entity.id, op: 'ud', value: entity.direction });
            }
            const poseInfo = this._choosePose();
            if (poseInfo.speedMultiplier > 0) {
                const speedValue = poseInfo.speedMultiplier * this.gridSize;
                entity.speed = speedValue;
                entity.speedMultiplier = poseInfo.speedMultiplier;
                deltas.push({ id: entity.id, op: 'us', value: speedValue });
            } else if (entity.speed !== 0) {
                entity.speed = 0;
                entity.speedMultiplier = 0;
                deltas.push({ id: entity.id, op: 'us', value: 0 });
            }
            entity.pose = poseInfo.value;
            deltas.push({ id: entity.id, op: 'up', value: poseInfo.value });
        }
        if (deltas.length) {
            this.emit('delta', deltas);
        }
    }

    _choosePose() {
        const weighted = [
            { value: 0, speedMultiplier: 0, weight: 4 },
            { value: 100, speedMultiplier: 0, weight: 2 },
            { value: 1, speedMultiplier: 0, weight: 2 },
            { value: 4, speedMultiplier: 0, weight: 1 },
            { value: 5, speedMultiplier: 0, weight: 1 },
            { value: 2, speedMultiplier: 1, weight: 8 },
            { value: 102, speedMultiplier: 1, weight: 3 },
            { value: 3, speedMultiplier: 2, weight: 7 },
            { value: 3, speedMultiplier: 3, weight: 5 }
        ];
        const total = weighted.reduce((sum, item) => sum + item.weight, 0);
        let pick = this.random() * total;
        for (const item of weighted) {
            pick -= item.weight;
            if (pick <= 0) {
                return { value: item.value, speedMultiplier: item.speedMultiplier };
            }
        }
        return { value: 0, speedMultiplier: 0 };
    }

    _updateMovement(deltaMS) {
        const dtSeconds = deltaMS / 1000;
        if (dtSeconds <= 0) return;
        const deltas = [];
        const directionUpdates = [];
        this.locationAccumulator += deltaMS;
        for (const state of this.entities.values()) {
            if (!state || state.speed <= 0) continue;
            const previousIndex = state.gridY * this.gridNumX + state.gridX;
            const distance = state.speed * dtSeconds;
            let dx = 0;
            let dy = 0;
            const diag = distance * Math.SQRT1_2;
            switch (state.direction & 7) {
                case 0: dy -= distance; break;
                case 1: dx += diag; dy -= diag; break;
                case 2: dx += distance; break;
                case 3: dx += diag; dy += diag; break;
                case 4: dy += distance; break;
                case 5: dx -= diag; dy += diag; break;
                case 6: dx -= distance; break;
                case 7: dx -= diag; dy -= diag; break;
            }
            state.offlineX += dx;
            state.offlineY += dy;

            let bounced = false;
            if (state.offlineX < 0) {
                state.offlineX = 0;
                bounced = true;
            }
            if (state.offlineY < 0) {
                state.offlineY = 0;
                bounced = true;
            }
            if (state.offlineX > (this.gridNumX - 1) * this.gridSize) {
                state.offlineX = (this.gridNumX - 1) * this.gridSize;
                bounced = true;
            }
            if (state.offlineY > (this.gridNumY - 1) * this.gridSize) {
                state.offlineY = (this.gridNumY - 1) * this.gridSize;
                bounced = true;
            }
            if (bounced) {
                state.direction = (state.direction + 4) % 8;
                directionUpdates.push({ id: state.id, op: 'ud', value: state.direction });
            }

            const newGridX = Math.max(0, Math.min(this.gridNumX - 1, Math.floor(state.offlineX / this.gridSize)));
            const newGridY = Math.max(0, Math.min(this.gridNumY - 1, Math.floor(state.offlineY / this.gridSize)));
            if (newGridX !== state.gridX || newGridY !== state.gridY) {
                const newIndex = newGridY * this.gridNumX + newGridX;
                if (this.grid[newIndex]) {
                    state.offlineX = (state.gridX + 0.5) * this.gridSize;
                    state.offlineY = (state.gridY + 0.5) * this.gridSize;
                    state.speed = 0;
                    state.speedMultiplier = 0;
                    state.pose = 0;
                    deltas.push({ id: state.id, op: 'us', value: 0 });
                    deltas.push({ id: state.id, op: 'up', value: 0 });
                    const packed = (state.gridX << 16) | state.gridY;
                    deltas.push({ id: state.id, op: 'ug', value: packed });
                } else {
                    this.grid[previousIndex] = 0;
                    this.grid[newIndex] = state.id;
                    state.gridX = newGridX;
                    state.gridY = newGridY;
                    const packed = (newGridX << 16) | newGridY;
                    deltas.push({ id: state.id, op: 'ug', value: packed });
                }
            }
        }
        if (this.locationAccumulator >= 100) {
            this.locationAccumulator = 0;
            for (const state of this.entities.values()) {
                if (!state || state.speed <= 0) continue;
                const packed = (state.gridX << 16) | state.gridY;
                deltas.push({ id: state.id, op: 'ug', value: packed });
            }
        }
        const bundle = deltas.concat(directionUpdates);
        if (bundle.length) {
            this.emit('delta', bundle);
        }
    }
}

module.exports = MockWorld;

