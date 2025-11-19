const EventEmitter = require('events');

/**
 * GameWorld - Actual game world for player characters
 * This is separate from the main GameWorld.js which is used for general game world management
 */
class GameWorld extends EventEmitter {
    constructor(options = {}) {
        super();
        this.gridSize = options.gridSize || 32;
        this.gridNumX = options.gridNumX || 512;
        this.gridNumY = options.gridNumY || 512;
        this.updateInterval = options.updateInterval || 2000; // Default 2000ms timer for periodic updates
        this.grid = new Array(this.gridNumX * this.gridNumY).fill(0);
        this.entities = new Map();
        this.dynamicIdCounter = 65536;
        this.movementInterval = null;
    }

    start() {
        if (this.movementInterval) return;
        let lastTick = Date.now();
        this.movementInterval = setInterval(() => {
            const now = Date.now();
            const delta = now - lastTick;
            lastTick = now;
            this._updateMovement(delta);
        }, 1000 / 30); // 30 FPS update
    }

    stop() {
        if (this.movementInterval) {
            clearInterval(this.movementInterval);
            this.movementInterval = null;
        }
    }

    /**
     * Build insert payload for character
     * @param {Object} character - Character data
     * @param {number} gridX - Grid X coordinate
     * @param {number} gridY - Grid Y coordinate
     * @returns {Uint8Array} Binary payload
     */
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
        payload[18] = 4; // Default direction
        payload[19] = 0; // Default pose (idle)
        payload[20] = 0; // Default speed (stopped)
        return payload;
    }

    /**
     * Update movement for all entities
     * @param {number} deltaMS - Time delta in milliseconds
     * @private
     */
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
                    
                    // Check if reached target
                    if (targetDx === 0 && targetDy === 0) {
                        // Reached target, stop movement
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
                            state.direction = targetDirection;
                            updatedFields.push('d'); // direction changed
                        }
                    }
                } else {
                    // Entity has speed but no target - stop movement
                    state.speed = 0;
                    state.pose = 0;
                    updatedFields.push('s'); // speed changed
                    updatedFields.push('p'); // pose changed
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
                        console.warn(`Grid inconsistency for entity ${state.id}: grid[${currentIndex}] = ${this.grid[currentIndex]}, expected ${state.id}`);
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
                            if (this.grid[currentIndex] === state.id) {
                                this.grid[currentIndex] = 0;
                            } else if (this.grid[currentIndex] !== 0) {
                                this.grid[currentIndex] = 0;
                            }
                            
                            // Double-check new position is still empty before setting
                            if (this.grid[newIndex] && this.grid[newIndex] !== 0 && this.grid[newIndex] !== state.id) {
                                // Race condition detected
                                console.warn(`Race condition: Entity ${state.id} moving to [${newGridX}, ${newGridY}] but grid[${newIndex}] = ${this.grid[newIndex]}`);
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
            
            // If timer expired, send all fields (complete state update)
            if (timerExpired) {
                // Add all updateable fields when timer expires to ensure complete state sync
                if (!updatedFields.includes('g')) {
                    updatedFields.push('g'); // grid position
                }
                if (!updatedFields.includes('d')) {
                    updatedFields.push('d'); // direction
                }
                if (!updatedFields.includes('s')) {
                    updatedFields.push('s'); // speed
                }
                if (!updatedFields.includes('p')) {
                    updatedFields.push('p'); // pose
                }
            }
            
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
     * Get entity at specific grid position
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
     * Get all entities in the judging area (2x viewport size)
     * @param {Object} viewGridPort - View grid port {left, top, width, height}
     * @returns {Set} Set of entity IDs in the judging area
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
     * Move a character to a target grid position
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
    }

    /**
     * Get snapshot of all entities for initial sync
     * @returns {Array} Array of delta objects
     */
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

    /**
     * Clear all entities from the world
     */
    clear() {
        this.grid.fill(0);
        this.entities.clear();
        this.dynamicIdCounter = 65536;
    }
}

module.exports = GameWorld;

