/**
 * PlayerManager - Manages all player states
 * Stores player information including camera location, viewGridPort, character object, etc.
 */
class PlayerManager {
    constructor() {
        // Map of player ID to player state
        this.players = new Map();
    }

    /**
     * Get or initialize the set of visible entity IDs for a player
     * @param {string|number} playerId - Player ID
     * @returns {Set} Set of visible entity IDs
     */
    getVisibleEntityIds(playerId) {
        const player = this.players.get(playerId);
        if (!player) {
            return new Set();
        }
        if (!player.visibleEntityIds) {
            player.visibleEntityIds = new Set();
        }
        return player.visibleEntityIds;
    }

    /**
     * Update the set of visible entity IDs for a player
     * @param {string|number} playerId - Player ID
     * @param {Set} entityIds - Set of entity IDs that are currently visible
     */
    setVisibleEntityIds(playerId, entityIds) {
        const player = this.players.get(playerId);
        if (player) {
            player.visibleEntityIds = entityIds;
            player.lastUpdate = Date.now();
        }
    }

    /**
     * Get or initialize the set of entity IDs that have received i0 inserts for a player
     * @param {string|number} playerId - Player ID
     * @returns {Set} Set of entity IDs that have received inserts
     */
    getEntitiesWithInsertSent(playerId) {
        const player = this.players.get(playerId);
        if (!player) {
            return new Set();
        }
        if (!player.entitiesWithInsertSent) {
            player.entitiesWithInsertSent = new Set();
        }
        return player.entitiesWithInsertSent;
    }

    /**
     * Mark an entity as having received an i0 insert
     * @param {string|number} playerId - Player ID
     * @param {number} entityId - Entity ID
     */
    markEntityInsertSent(playerId, entityId) {
        const player = this.players.get(playerId);
        if (player) {
            if (!player.entitiesWithInsertSent) {
                player.entitiesWithInsertSent = new Set();
            }
            player.entitiesWithInsertSent.add(entityId);
            player.lastUpdate = Date.now();
        }
    }

    /**
     * Mark multiple entities as having received i0 inserts
     * @param {string|number} playerId - Player ID
     * @param {Set|Array} entityIds - Entity IDs to mark
     */
    markEntitiesInsertSent(playerId, entityIds) {
        const player = this.players.get(playerId);
        if (player) {
            if (!player.entitiesWithInsertSent) {
                player.entitiesWithInsertSent = new Set();
            }
            for (const entityId of entityIds) {
                player.entitiesWithInsertSent.add(entityId);
            }
            player.lastUpdate = Date.now();
        }
    }

    /**
     * Remove an entity from the set of entities that have received inserts
     * Called when an entity is removed from the world (r0 delta)
     * @param {string|number} playerId - Player ID
     * @param {number} entityId - Entity ID
     */
    removeEntityInsertSent(playerId, entityId) {
        const player = this.players.get(playerId);
        if (player && player.entitiesWithInsertSent) {
            player.entitiesWithInsertSent.delete(entityId);
            player.lastUpdate = Date.now();
        }
    }

    /**
     * Create or update a player
     * @param {string|number} playerId - Unique player identifier
     * @param {Object} playerState - Player state object
     * @param {Object} [playerState.cameraLocation] - Camera location {x, y}
     * @param {Object} [playerState.viewGridPort] - View grid port {left, top, width, height}
     * @param {Object} [playerState.character] - Character object
     * @param {Object} [playerState.metadata] - Additional metadata
     */
    upsertPlayer(playerId, playerState = {}) {
        const existing = this.players.get(playerId) || {};
        this.players.set(playerId, {
            ...existing,
            ...playerState,
            lastUpdate: Date.now()
        });
    }

    /**
     * Get player state by ID
     * @param {string|number} playerId - Player ID
     * @returns {Object|null} Player state or null if not found
     */
    getPlayer(playerId) {
        return this.players.get(playerId) || null;
    }

    /**
     * Update player camera location
     * @param {string|number} playerId - Player ID
     * @param {number} x - Camera X position
     * @param {number} y - Camera Y position
     */
    updateCameraLocation(playerId, x, y) {
        const player = this.players.get(playerId);
        if (player) {
            player.cameraLocation = { x, y };
            player.lastUpdate = Date.now();
        }
    }

    /**
     * Update player viewGridPort
     * @param {string|number} playerId - Player ID
     * @param {number} left - Left grid coordinate
     * @param {number} top - Top grid coordinate
     * @param {number} width - Width in grids
     * @param {number} height - Height in grids
     */
    updateViewGridPort(playerId, left, top, width, height) {
        const player = this.players.get(playerId);
        if (player) {
            // Calculate right and bottom: if width=5 starting at left=10, cells are 10-14, so right=14 (left+width-1)
            player.viewGridPort = {
                left,
                top,
                width,
                height,
                right: left + width - 1,
                bottom: top + height - 1
            };
            player.lastUpdate = Date.now();
            // Debug: log viewGridPort update
            console.log(`[PlayerManager] Updated viewGridPort for ${playerId}: ${left},${top} ${width}x${height} (right=${player.viewGridPort.right}, bottom=${player.viewGridPort.bottom})`);
        }
    }

    /**
     * Update player character object
     * @param {string|number} playerId - Player ID
     * @param {Object} character - Character object
     */
    updateCharacter(playerId, character) {
        const player = this.players.get(playerId);
        if (player) {
            player.character = character;
            player.lastUpdate = Date.now();
        }
    }

    /**
     * Update player status (heartbeat or regular status update)
     * @param {string|number} playerId - Player ID
     * @param {Object} status - Status data
     */
    updatePlayerStatus(playerId, status = {}) {
        const player = this.players.get(playerId);
        if (player) {
            // Merge status updates
            Object.assign(player, status);
            player.lastUpdate = Date.now();
            player.lastHeartbeat = Date.now();
        }
    }

    /**
     * Handle player operation (instant update)
     * @param {string|number} playerId - Player ID
     * @param {Object} operation - Operation data
     */
    handlePlayerOperation(playerId, operation) {
        const player = this.players.get(playerId);
        if (player) {
            // Handle instant operations like movement, actions, etc.
            if (operation.type === 'movement') {
                // Update character position
                if (operation.character) {
                    player.character = { ...player.character, ...operation.character };
                }
            } else if (operation.type === 'action') {
                // Handle player actions
                if (player.character) {
                    player.character.lastAction = operation.action;
                    player.character.lastActionTime = Date.now();
                }
            }
            // Allow custom operation handlers
            if (operation.data) {
                Object.assign(player, operation.data);
            }
            player.lastUpdate = Date.now();
        }
    }

    /**
     * Remove a player
     * @param {string|number} playerId - Player ID
     * @returns {boolean} True if player was removed, false if not found
     */
    removePlayer(playerId) {
        return this.players.delete(playerId);
    }

    /**
     * Get all players
     * @returns {Map} Map of all players
     */
    getAllPlayers() {
        return this.players;
    }

    /**
     * Get all player IDs
     * @returns {Array} Array of player IDs
     */
    getAllPlayerIds() {
        return Array.from(this.players.keys());
    }

    /**
     * Clean up stale players (players that haven't updated in a while)
     * @param {number} maxAge - Maximum age in milliseconds (default: 5 minutes)
     * @returns {Array} Array of removed player IDs
     */
    cleanupStalePlayers(maxAge = 5 * 60 * 1000) {
        const now = Date.now();
        const removed = [];
        for (const [playerId, player] of this.players.entries()) {
            if (player.lastUpdate && (now - player.lastUpdate) > maxAge) {
                this.players.delete(playerId);
                removed.push(playerId);
            }
        }
        return removed;
    }

    /**
     * Check if a player exists
     * @param {string|number} playerId - Player ID
     * @returns {boolean} True if player exists
     */
    hasPlayer(playerId) {
        return this.players.has(playerId);
    }
}

module.exports = PlayerManager;

