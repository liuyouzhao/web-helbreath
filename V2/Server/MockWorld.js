const EventEmitter = require('events');
const CharacterRandomGenerator = require('./CharacterRandomGenerator');

class GameWorld extends EventEmitter {
    constructor(options = {}) {
        super();
        this.gridSize = options.gridSize || 32;
        this.gridNumX = options.gridNumX || 512;
        this.gridNumY = options.gridNumY || 512;
        this.behaviorInterval = options.behaviorInterval || 1200;
        this.updateInterval = options.updateInterval || 2000; // Default 2000ms timer for periodic updates
        this.grid = new Array(this.gridNumX * this.gridNumY).fill(0);
        this.entities = new Map();
        this.dynamicIdCounter = 65536;
        this.random = Math.random;
        this.characterGenerator = new CharacterRandomGenerator();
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
        let attempts = 0;
        const maxAttempts = count * 10; // Try up to 10x the count to find empty spaces
        
        for (let i = 0; i < count && attempts < maxAttempts; attempts++) {
            const gridX = Math.max(0, Math.min(this.gridNumX - 1, centerGX + Math.floor((this.random() * 2 - 1) * radiusX)));
            const gridY = Math.max(0, Math.min(this.gridNumY - 1, centerGY + Math.floor((this.random() * 2 - 1) * radiusY)));
            const index = gridY * this.gridNumX + gridX;
            
            // Double-check grid is empty before spawning
            const existingId = this.grid[index];
            if (existingId && existingId !== 0) {
                // Grid is occupied, skip this attempt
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
                speed: 0, // Grids per second: 0 = stopped, 1 = walking, 2 = running
                speedMultiplier: 0,
                gender: character.gender === 'female' ? 'f' : 'm',
                skin: character.skin === 'yellow' ? 'y' : (character.skin === 'black' ? 'b' : 'w'),
                appr1: character.appr1 >>> 0,
                appr2: character.appr2 >>> 0,
                appr3: character.appr3 >>> 0,
                appr4: character.appr4 >>> 0,
                apprColor: character.apprColor >>> 0,
                updateTimer: this.updateInterval, // Timer for periodic state updates
                movementTimer: 0 // Accumulator for grid movement (in milliseconds)
            });
            
            // Set grid position atomically (should be empty at this point)
            if (this.grid[index] && this.grid[index] !== 0) {
                console.warn(`Race condition detected: grid[${index}] was set to ${this.grid[index]} while spawning entity ${id}`);
                // Don't spawn here, try next iteration
                this.entities.delete(id);
                continue;
            }
            this.grid[index] = id;
            i++; // Only increment spawn counter on successful spawn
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
        const charactersHavingDeltas = [];
        
        for (let i = 0; i < sampleSize; i++) {
            const entity = entries[Math.floor(this.random() * entries.length)];
            if (!entity) continue;
            const updatedFields = [];
            
            const newDirection = Math.floor(this.random() * 8);
            if (newDirection !== entity.direction) {
                entity.direction = newDirection;
                updatedFields.push('d'); // direction
            }
            
            const poseInfo = this._choosePose();
            // Convert speedMultiplier to grids per second: 1 = walking, 2+ = running
            const gridSpeed = poseInfo.speedMultiplier > 0 ? Math.min(2, poseInfo.speedMultiplier) : 0;
            if (entity.speed !== gridSpeed) {
                entity.speed = gridSpeed;
                entity.speedMultiplier = poseInfo.speedMultiplier;
                updatedFields.push('s'); // speed
            }
            
            if (entity.pose !== poseInfo.value) {
                entity.pose = poseInfo.value;
                updatedFields.push('p'); // pose
            }
            
            if (updatedFields.length > 0) {
                charactersHavingDeltas.push({
                    character: entity,
                    updatedFields: updatedFields
                });
            }
        }
        
        if (charactersHavingDeltas.length > 0) {
            this.emit('charactersHavingDeltas', charactersHavingDeltas);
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
        if (deltaMS <= 0) return;
        const charactersHavingDeltas = [];
        const MOVEMENT_INTERVAL_MS = 1000; // 1 second = 1 grid movement cycle
        
        for (const state of this.entities.values()) {
            if (!state) continue;
            const updatedFields = [];
            
            // Initialize timers if not set
            if (state.updateTimer === undefined) {
                state.updateTimer = this.updateInterval;
            }
            if (state.movementTimer === undefined) {
                state.movementTimer = 0;
            }
            
            // Decrement update timer (for periodic state updates)
            state.updateTimer -= deltaMS;
            const timerExpired = state.updateTimer <= 0;
            
            // If timer expired, reset it
            if (timerExpired) {
                state.updateTimer = this.updateInterval;
            }
            
            // Grid-based movement: move 1 grid at a time based on speed
            // Speed 1 = 1 grid per second (1000ms per grid)
            // Speed 2 = 2 grids per second (500ms per grid)
            if (state.speed > 0) {
                // If entity has a target, recalculate direction towards target
                if (state.hasTarget && state.targetGridX !== undefined && state.targetGridY !== undefined) {
                    const targetDx = state.targetGridX - state.gridX;
                    const targetDy = state.targetGridY - state.gridY;
                    
                    console.log(`[GameWorld] Entity ${state.id} has target (${state.targetGridX}, ${state.targetGridY}), current (${state.gridX}, ${state.gridY}), dx=${targetDx}, dy=${targetDy}, speed=${state.speed}`);
                    
                    // Check if reached target
                    if (targetDx === 0 && targetDy === 0) {
                        // Reached target, stop movement
                        console.log(`[GameWorld] Entity ${state.id} reached target, stopping`);
                        state.speed = 0;
                        state.pose = 0; // Return to idle
                        state.hasTarget = false;
                        state.targetGridX = undefined;
                        state.targetGridY = undefined;
                        updatedFields.push('s'); // speed changed
                        updatedFields.push('p'); // pose changed
                    } else {
                        // Calculate direction towards target
                        let targetDirection = 4; // Default: down
                        if (targetDx === 0) {
                            targetDirection = targetDy > 0 ? 4 : 0; // Down or Up
                        } else if (targetDy === 0) {
                            targetDirection = targetDx > 0 ? 2 : 6; // Right or Left
                        } else {
                            // Diagonal
                            if (targetDx > 0 && targetDy > 0) targetDirection = 3; // DOWN-RIGHT
                            else if (targetDx > 0 && targetDy < 0) targetDirection = 1; // UP-RIGHT
                            else if (targetDx < 0 && targetDy > 0) targetDirection = 5; // DOWN-LEFT
                            else if (targetDx < 0 && targetDy < 0) targetDirection = 7; // UP-LEFT
                        }
                        
                        // Update direction if changed
                        if (state.direction !== targetDirection) {
                            console.log(`[GameWorld] Entity ${state.id} direction changed from ${state.direction} to ${targetDirection}`);
                            state.direction = targetDirection;
                            updatedFields.push('d'); // direction changed
                        }
                    }
                }
                
                const movementInterval = MOVEMENT_INTERVAL_MS / state.speed; // Time per grid movement
                state.movementTimer += deltaMS;
                
                // Move one grid at a time until timer is exhausted
                while (state.movementTimer >= movementInterval && state.speed > 0) {
                    state.movementTimer -= movementInterval;
                    
                    // Store current position BEFORE any updates
                    const currentGridX = state.gridX;
                    const currentGridY = state.gridY;
                    const currentIndex = currentGridY * this.gridNumX + currentGridX;
                    
                    // Verify the grid is consistent (defensive check)
                    if (this.grid[currentIndex] !== state.id && this.grid[currentIndex] !== 0) {
                        // Grid inconsistency detected - entity is not where it should be
                        // This shouldn't happen, but if it does, fix it
                        console.warn(`Grid inconsistency for entity ${state.id}: grid[${currentIndex}] = ${this.grid[currentIndex]}, expected ${state.id}`);
                        // Clear the incorrect entry if it's a different entity
                        if (this.grid[currentIndex] !== state.id) {
                            this.grid[currentIndex] = 0;
                        }
                    }
                    
                    // Calculate movement delta based on direction (1 grid per move)
                    const dir = state.direction & 7;
                    let deltaGridX = 0;
                    let deltaGridY = 0;
                    
                    switch (dir) {
                        case 0: // UP
                            deltaGridY = -1;
                            break;
                        case 1: // UP-RIGHT
                            deltaGridX = 1;
                            deltaGridY = -1;
                            break;
                        case 2: // RIGHT
                            deltaGridX = 1;
                            break;
                        case 3: // DOWN-RIGHT
                            deltaGridX = 1;
                            deltaGridY = 1;
                            break;
                        case 4: // DOWN
                            deltaGridY = 1;
                            break;
                        case 5: // DOWN-LEFT
                            deltaGridX = -1;
                            deltaGridY = 1;
                            break;
                        case 6: // LEFT
                            deltaGridX = -1;
                            break;
                        case 7: // UP-LEFT
                            deltaGridX = -1;
                            deltaGridY = -1;
                            break;
                    }
                    
                    // Calculate new grid position
                    let newGridX = currentGridX + deltaGridX;
                    let newGridY = currentGridY + deltaGridY;
                    
                    // If has target, check if we should stop at target
                    if (state.hasTarget && state.targetGridX !== undefined && state.targetGridY !== undefined) {
                        // Check if next move would overshoot target
                        const remainingDx = state.targetGridX - currentGridX;
                        const remainingDy = state.targetGridY - currentGridY;
                        
                        // If moving in wrong direction or would overshoot, stop at target
                        if ((deltaGridX !== 0 && Math.sign(deltaGridX) !== Math.sign(remainingDx)) ||
                            (deltaGridY !== 0 && Math.sign(deltaGridY) !== Math.sign(remainingDy)) ||
                            (Math.abs(remainingDx) < Math.abs(deltaGridX)) ||
                            (Math.abs(remainingDy) < Math.abs(deltaGridY))) {
                            // Stop at target
                            newGridX = state.targetGridX;
                            newGridY = state.targetGridY;
                            state.speed = 0;
                            state.pose = 0;
                            state.hasTarget = false;
                            state.targetGridX = undefined;
                            state.targetGridY = undefined;
                            updatedFields.push('s'); // speed changed
                            updatedFields.push('p'); // pose changed
                        }
                    }
                    
                    // Clamp to world bounds
                    newGridX = Math.max(0, Math.min(this.gridNumX - 1, newGridX));
                    newGridY = Math.max(0, Math.min(this.gridNumY - 1, newGridY));
                    
                    // Check if new position is valid (not occupied and within bounds)
                    if (newGridX !== currentGridX || newGridY !== currentGridY) {
                        const newIndex = newGridY * this.gridNumX + newGridX;
                        
                        // Check if target grid is walkable (if mapWalkable is available)
                        if (this.mapWalkable && this.mapWalkable[newIndex] === false) {
                            // Collision: tile is not walkable
                            state.direction = (state.direction + 4) % 8;
                            updatedFields.push('d'); // direction changed
                            // Stop movement on collision
                            state.speed = 0;
                            state.speedMultiplier = 0;
                            state.pose = 0;
                            updatedFields.push('s'); // speed changed
                            updatedFields.push('p'); // pose changed
                            state.movementTimer = 0; // Reset timer when stopped
                            break; // Stop trying to move
                        }
                        
                        // Check if target grid is occupied
                        const occupyingId = this.grid[newIndex];
                        if (occupyingId && occupyingId !== 0 && occupyingId !== state.id) {
                            // Collision: another entity is already there
                            state.direction = (state.direction + 4) % 8;
                            updatedFields.push('d'); // direction changed
                            // Stop movement on collision
                            state.speed = 0;
                            state.speedMultiplier = 0;
                            state.pose = 0;
                            updatedFields.push('s'); // speed changed
                            updatedFields.push('p'); // pose changed
                            state.movementTimer = 0; // Reset timer when stopped
                            break; // Stop trying to move
                        } else {
                            // Move to new position: clear old, set new, update state
                            // Verify we own the current position before clearing it
                            if (this.grid[currentIndex] !== state.id && this.grid[currentIndex] !== 0) {
                                // Grid inconsistency - another entity is in our expected position
                                console.warn(`Grid inconsistency: Entity ${state.id} at [${currentGridX}, ${currentGridY}] but grid[${currentIndex}] = ${this.grid[currentIndex]}`);
                            }
                            
                            // Clear old position only if it's ours
                            if (this.grid[currentIndex] === state.id) {
                                this.grid[currentIndex] = 0;
                            } else if (this.grid[currentIndex] !== 0) {
                                // Clear it anyway to prevent corruption (another entity shouldn't be here)
                                this.grid[currentIndex] = 0;
                            }
                            
                            // Double-check new position is still empty before setting
                            if (this.grid[newIndex] && this.grid[newIndex] !== 0 && this.grid[newIndex] !== state.id) {
                                // Race condition detected - another entity moved here
                                console.warn(`Race condition: Entity ${state.id} moving to [${newGridX}, ${newGridY}] but grid[${newIndex}] = ${this.grid[newIndex]}`);
                                // Bounce instead of overwriting
                                state.direction = (state.direction + 4) % 8;
                                updatedFields.push('d');
                                state.movementTimer = 0;
                                break;
                            }
                            
                            // Set new position
                            this.grid[newIndex] = state.id;
                            state.gridX = newGridX;
                            state.gridY = newGridY;
                            updatedFields.push('g'); // grid position changed
                            console.log(`[GameWorld] Entity ${state.id} moved from (${currentGridX}, ${currentGridY}) to (${newGridX}, ${newGridY})`);
                        }
                    } else {
                        // Hit boundary (clamped to same position), bounce
                        state.direction = (state.direction + 4) % 8;
                        updatedFields.push('d'); // direction changed
                        state.movementTimer = 0; // Reset timer when bouncing
                        break; // Stop trying to move
                    }
                }
            } else {
                // Not moving, reset movement timer
                state.movementTimer = 0;
            }
            
            // If timer expired, only send fields that actually changed
            // Do NOT force send updates for unchanged fields - this causes animation jitter
            // Only send updates when values actually change (handled above in movement logic)
            // Periodic sync is not needed if nothing changed - client maintains its own state
            
            // Add character to updates if there are any field changes or timer expired
            if (updatedFields.length > 0) {
                charactersHavingDeltas.push({
                    character: state,
                    updatedFields: updatedFields
                });
            }
        }
        
        if (charactersHavingDeltas.length > 0) {
            this.emit('charactersHavingDeltas', charactersHavingDeltas);
        }
    }

    /**
     * Get all entity IDs that are within the judging area for a viewGridPort
     * @param {Object} viewGridPort - View grid port {left, top, width, height, right, bottom}
     * @returns {Set} Set of entity IDs within the judging area
     */
    getEntitiesInJudgingArea(viewGridPort) {
        if (!viewGridPort || !viewGridPort.width || !viewGridPort.height) {
            return new Set();
        }

        // Expand viewport to 2x size (2*width x 2*height), centered on the viewport
        // Viewport spans from left to (left + width - 1) inclusive
        // Calculate viewport center precisely, then expand by viewport width/height on each side
        
        // Calculate viewport bounds (inclusive)
        const viewportRight = viewGridPort.left + viewGridPort.width - 1;
        const viewportBottom = viewGridPort.top + viewGridPort.height - 1;
        
        // Calculate viewport center (using average for precise centering)
        const viewportCenterX = (viewGridPort.left + viewportRight) / 2;
        const viewportCenterY = (viewGridPort.top + viewportBottom) / 2;
        
        // Judging area is exactly 2x viewport size
        // Extend by viewport width on each side horizontally, viewport height on each side vertically
        const judgingLeft = Math.floor(viewportCenterX - viewGridPort.width * 2);
        const judgingTop = Math.floor(viewportCenterY - viewGridPort.height * 2);
        const judgingRight = Math.floor(viewportCenterX + viewGridPort.width * 2 - 1);
        const judgingBottom = Math.floor(viewportCenterY + viewGridPort.height * 2 - 1);
        
        // Clamp to world bounds
        const left = Math.max(0, judgingLeft);
        const right = Math.min(this.gridNumX - 1, judgingRight);
        const top = Math.max(0, judgingTop);
        const bottom = Math.min(this.gridNumY - 1, judgingBottom);

        const entityIds = new Set();
        for (const entity of this.entities.values()) {
            if (!entity) continue;
            // Check if entity is within judging area bounds (inclusive on both ends)
            if (entity.gridX >= left && entity.gridX <= right && 
                entity.gridY >= top && entity.gridY <= bottom) {
                entityIds.add(entity.id);
            }
        }
        return entityIds;
    }

    /**
     * Create a full insert delta (i0) for an entity
     * @param {number} entityId - Entity ID
     * @returns {Object|null} Insert delta object or null if entity not found
     */
    createInsertDeltaForEntity(entityId) {
        const entity = this.entities.get(entityId);
        if (!entity) return null;

        // Build payload directly from entity data (same as getSnapshot)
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
        
        return { id: entity.id, op: 'i0', value: Array.from(payload) };
    }

    /**
     * Filter deltas for a specific player based on their viewGridPort
     * Only includes deltas for entities that are within the expanded judging area
     * The judging area is 2x the viewport size (2*width x 2*height), centered on the viewport
     * @param {Array} deltas - Array of delta objects
     * @param {Object} viewGridPort - View grid port {left, top, width, height, right, bottom}
     * @param {number} [margin=2] - Margin parameter (deprecated, kept for compatibility but not used)
     * @returns {Array} Filtered array of deltas
     */
    filterDeltasForPlayer(deltas, viewGridPort, margin = 2) {
        if (!deltas || deltas.length === 0) {
            return [];
        }

        if (!viewGridPort || !viewGridPort.width || !viewGridPort.height) {
            // If viewGridPort is invalid, return all deltas (fallback)
            return deltas;
        }

        // Expand viewport to 2x size (2*width x 2*height), centered on the viewport
        // Viewport spans from left to (left + width - 1) inclusive
        // Calculate viewport center precisely, then expand by viewport width/height on each side
        
        // Calculate viewport bounds (inclusive)
        const viewportRight = viewGridPort.left + viewGridPort.width - 1;
        const viewportBottom = viewGridPort.top + viewGridPort.height - 1;
        
        // Calculate viewport center (using average for precise centering)
        const viewportCenterX = (viewGridPort.left + viewportRight) / 2;
        const viewportCenterY = (viewGridPort.top + viewportBottom) / 2;
        
        // Judging area is exactly 2x viewport size
        // Extend by viewport width on each side horizontally, viewport height on each side vertically
        const judgingLeft = Math.floor(viewportCenterX - viewGridPort.width);
        const judgingTop = Math.floor(viewportCenterY - viewGridPort.height);
        const judgingRight = Math.floor(viewportCenterX + viewGridPort.width - 1);
        const judgingBottom = Math.floor(viewportCenterY + viewGridPort.height - 1);
        
        // Clamp to world bounds
        const left = Math.max(0, judgingLeft);
        const right = Math.min(this.gridNumX - 1, judgingRight);
        const top = Math.max(0, judgingTop);
        const bottom = Math.min(this.gridNumY - 1, judgingBottom);

        const filtered = [];

        for (const delta of deltas) {
            if (!delta || !delta.id) {
                continue;
            }

            let gridX = null;
            let gridY = null;

            // Extract grid position based on operation type
            switch (delta.op) {
                case 'i0': {
                    // Insert operation: value is array with gridX at [0,1] and gridY at [2,3]
                    if (delta.value && Array.isArray(delta.value) && delta.value.length >= 4) {
                        gridX = (delta.value[0] << 8) | delta.value[1];
                        gridY = (delta.value[2] << 8) | delta.value[3];
                    }
                    break;
                }
                case 'ug': {
                    // Update grid operation: value is packed (gridX << 16) | gridY
                    if (typeof delta.value === 'number') {
                        gridX = (delta.value >> 16) & 0xFFFF;
                        gridY = delta.value & 0xFFFF;
                    }
                    break;
                }
                case 'ud':
                case 'us':
                case 'up': {
                    // Update direction/speed/pose: need to get grid position from entity
                    const entity = this.entities.get(delta.id);
                    if (entity) {
                        gridX = entity.gridX;
                        gridY = entity.gridY;
                    }
                    break;
                }
                case 'r0': {
                    // Remove operation: need to get grid position from entity before removal
                    const entity = this.entities.get(delta.id);
                    if (entity) {
                        gridX = entity.gridX;
                        gridY = entity.gridY;
                    }
                    break;
                }
                default: {
                    // For unknown operations, try to get grid position from entity
                    const entity = this.entities.get(delta.id);
                    if (entity) {
                        gridX = entity.gridX;
                        gridY = entity.gridY;
                    }
                    break;
                }
            }

            // If we couldn't extract grid position, include the delta (better safe than sorry)
            if (gridX === null || gridY === null) {
                filtered.push(delta);
                continue;
            }
            
            // Check if position is within judging area bounds
            const positionInJudgingArea = (gridX >= left && gridX <= right && gridY >= top && gridY <= bottom);
            
            if (positionInJudgingArea) {
                // Position from delta is in judging area, include it
                filtered.push(delta);
            } else {
                // Position from delta is outside judging area
                // However, check the entity's actual current position in case there's a timing issue
                // This is important because:
                // 1. Delta position might be slightly stale
                // 2. Entity might have moved since delta was generated
                // 3. Viewport might have shifted slightly
                const entity = this.entities.get(delta.id);
                if (entity) {
                    const entityInJudgingArea = (entity.gridX >= left && entity.gridX <= right && 
                                                  entity.gridY >= top && entity.gridY <= bottom);
                    if (entityInJudgingArea) {
                        // Entity's actual position is in judging area, include the delta
                        // This prevents entities from disappearing when they're still in the judging area
                        filtered.push(delta);
                    } else if (delta.op === 'r0') {
                        // Always include remove operations to ensure proper cleanup
                        filtered.push(delta);
                    }
                } else if (delta.op === 'r0') {
                    // Entity doesn't exist but this is a remove operation, include it
                    filtered.push(delta);
                }
            }
        }

        return filtered;
    }

    /**
     * Get entity ID at a specific grid position
     * @param {number} gridX - Grid X coordinate
     * @param {number} gridY - Grid Y coordinate
     * @returns {number|null} Entity ID or null if empty
     */
    getEntityAtGrid(gridX, gridY) {
        if (gridX < 0 || gridX >= this.gridNumX || gridY < 0 || gridY >= this.gridNumY) {
            return null;
        }
        const index = gridY * this.gridNumX + gridX;
        const entityId = this.grid[index];
        return entityId && entityId !== 0 ? entityId : null;
    }

    /**
     * Move a character to a target grid position
     * This will be handled by the movement update loop, but we can set a target
     * @param {number} characterId - Character ID
     * @param {number} targetGridX - Target grid X
     * @param {number} targetGridY - Target grid Y
     */
    moveCharacter(characterId, targetGridX, targetGridY) {
        const entity = this.entities.get(characterId);
        if (!entity) {
            console.warn(`[GameWorld] Character ${characterId} not found for movement`);
            return;
        }

        // Clamp to world bounds
        targetGridX = Math.max(0, Math.min(this.gridNumX - 1, targetGridX));
        targetGridY = Math.max(0, Math.min(this.gridNumY - 1, targetGridY));

        // Store target for movement system to process
        entity.targetGridX = targetGridX;
        entity.targetGridY = targetGridY;
        entity.hasTarget = true;
        
        console.log(`[GameWorld] moveCharacter: Entity ${characterId} target set to (${targetGridX}, ${targetGridY}), current (${entity.gridX}, ${entity.gridY}), speed=${entity.speed}`);
    }
}

module.exports = GameWorld;

