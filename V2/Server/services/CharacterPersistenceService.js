const { Pool } = require('pg');

/**
 * Character Persistence Service
 * Handles asynchronous saving of character positions and states to database
 * Runs every 180 seconds without blocking the main game loop
 */
class CharacterPersistenceService {
    constructor(dbConfig = {}, world = null) {
        // Database connection pool
        this.pool = new Pool({
            host: dbConfig.host || 'localhost',
            port: dbConfig.port || 5432,
            database: dbConfig.database || 'helbeathe',
            user: dbConfig.user || 'postgres',
            password: dbConfig.password || 'postgres',
            max: 5, // Smaller pool for background tasks
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 2000,
        });

        // Handle pool errors
        this.pool.on('error', (err) => {
            console.error('[CharacterPersistenceService] Database pool error:', err);
        });

        this.world = world;
        this.updateInterval = 180000; // 180 seconds (3 minutes)
        this.updateTimer = null;
        this.isUpdating = false; // Prevent concurrent updates
    }

    /**
     * Start the persistence service
     */
    start() {
        if (this.updateTimer) {
            console.warn('[CharacterPersistenceService] Service already started');
            return;
        }

        console.log(`[CharacterPersistenceService] Starting persistence service (interval: ${this.updateInterval / 1000}s)`);
        
        // Start the update timer
        this.updateTimer = setInterval(() => {
            this._performUpdate().catch(err => {
                console.error('[CharacterPersistenceService] Error in update cycle:', err);
            });
        }, this.updateInterval);

        // Perform initial update after a short delay
        setTimeout(() => {
            this._performUpdate().catch(err => {
                console.error('[CharacterPersistenceService] Error in initial update:', err);
            });
        }, 5000); // Wait 5 seconds before first update
    }

    /**
     * Stop the persistence service
     */
    stop() {
        if (this.updateTimer) {
            clearInterval(this.updateTimer);
            this.updateTimer = null;
            console.log('[CharacterPersistenceService] Persistence service stopped');
        }
    }

    /**
     * Perform asynchronous update of all characters
     * This method is non-blocking and runs in the background
     * @private
     */
    async _performUpdate() {
        // Skip if already updating
        if (this.isUpdating) {
            console.warn('[CharacterPersistenceService] Update already in progress, skipping...');
            return;
        }

        if (!this.world || !this.world.entities) {
            console.warn('[CharacterPersistenceService] World not available, skipping update');
            return;
        }

        this.isUpdating = true;
        const startTime = Date.now();

        try {
            // Get all entities that have characterId (player characters)
            const charactersToUpdate = [];
            for (const [entityId, entity] of this.world.entities.entries()) {
                // Only update entities that have a characterId (linked to database)
                if (entity.characterId && typeof entity.characterId === 'number') {
                    // Convert pose to mode string
                    const mode = this._poseToMode(entity.pose, entity.speed);
                    
                    charactersToUpdate.push({
                        characterId: entity.characterId,
                        gridX: entity.gridX || 0,
                        gridY: entity.gridY || 0,
                        direction: entity.direction || 4,
                        mode: mode,
                        level: entity.level || 1,
                        hp: entity.hp || 100,
                        maxHp: entity.maxHp || 100,
                        mp: entity.mp || 50,
                        maxMp: entity.maxMp || 50,
                        sp: entity.sp || 50,
                        maxSp: entity.maxSp || 50
                    });
                }
            }

            if (charactersToUpdate.length === 0) {
                console.log('[CharacterPersistenceService] No characters to update');
                this.isUpdating = false;
                return;
            }

            console.log(`[CharacterPersistenceService] Updating ${charactersToUpdate.length} characters...`);

            // Perform batch update asynchronously (non-blocking)
            // Use Promise.all to update all characters in parallel
            const updatePromises = charactersToUpdate.map(char => this._updateCharacter(char));
            await Promise.all(updatePromises);

            const duration = Date.now() - startTime;
            console.log(`[CharacterPersistenceService] Successfully updated ${charactersToUpdate.length} characters in ${duration}ms`);

        } catch (error) {
            console.error('[CharacterPersistenceService] Error updating characters:', error);
        } finally {
            this.isUpdating = false;
        }
    }

    /**
     * Update a single character in the database
     * @param {Object} char - Character data to update
     * @private
     */
    async _updateCharacter(char) {
        const updateQuery = `
            UPDATE characters
            SET 
                x = $1,
                y = $2,
                direction = $3,
                mode = $4,
                level = $5,
                hp = $6,
                max_hp = $7,
                mp = $8,
                max_mp = $9,
                sp = $10,
                max_sp = $11,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $12
        `;

        try {
            await this.pool.query(updateQuery, [
                char.gridX,
                char.gridY,
                char.direction,
                char.mode,
                char.level,
                char.hp,
                char.maxHp,
                char.mp,
                char.maxMp,
                char.sp,
                char.maxSp,
                char.characterId
            ]);
        } catch (error) {
            console.error(`[CharacterPersistenceService] Error updating character ${char.characterId}:`, error.message);
            throw error;
        }
    }

    /**
     * Convert pose and speed to mode string
     * @param {number} pose - Pose number
     * @param {number} speed - Speed value
     * @returns {string} Mode string
     * @private
     */
    _poseToMode(pose, speed) {
        // Remove combat offset if present (pose >= 100 means combat mode)
        const basePose = pose >= 100 ? pose - 100 : pose;
        
        if (speed === 0) {
            return 'idle';
        } else if (speed === 1) {
            return 'walking';
        } else if (speed >= 2) {
            return 'running';
        } else if (basePose === 4) {
            return 'attacking';
        } else if (basePose === 5) {
            return 'casting';
        } else if (basePose === 6) {
            return 'dying';
        } else if (basePose === 7) {
            return 'dead';
        }
        
        return 'idle';
    }

    /**
     * Close database connection pool
     */
    async close() {
        this.stop();
        await this.pool.end();
    }
}

module.exports = CharacterPersistenceService;

