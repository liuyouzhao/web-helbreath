const { Pool } = require('pg');

/**
 * Warband Data Access Object
 * Handles database operations for warband table
 */
class WarbandDAO {
    constructor(dbConfig = {}) {
        // Database connection pool
        this.pool = new Pool({
            host: dbConfig.host || 'localhost',
            port: dbConfig.port || 5432,
            database: dbConfig.database || 'helbeathe',
            user: dbConfig.user || 'postgres',
            password: dbConfig.password || 'postgres',
            max: 20,
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 2000,
        });

        // Handle pool errors
        this.pool.on('error', (err) => {
            console.error('[WarbandDAO] Database pool error:', err);
        });
    }

    /**
     * Create a new warband
     * @param {Object} warbandData - {name, player_id, lead_id, status, last_event}
     * @returns {Promise<Object>} Created warband object
     */
    async create(warbandData) {
        const query = `
            INSERT INTO warband (name, player_id, lead_id, status, last_event)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING *
        `;
        
        const values = [
            warbandData.name,
            warbandData.player_id,
            warbandData.lead_id,
            warbandData.status || 'assembled',
            warbandData.last_event || null
        ];

        try {
            const result = await this.pool.query(query, values);
            return this._mapRowToObject(result.rows[0]);
        } catch (error) {
            console.error('[WarbandDAO] Error creating warband:', error);
            throw error;
        }
    }

    /**
     * Get warband by ID
     * @param {number} id - Warband ID
     * @returns {Promise<Object|null>} Warband object or null
     */
    async getById(id) {
        const query = `SELECT * FROM warband WHERE id = $1`;
        
        try {
            const result = await this.pool.query(query, [id]);
            if (result.rows.length === 0) {
                return null;
            }
            return this._mapRowToObject(result.rows[0]);
        } catch (error) {
            console.error('[WarbandDAO] Error getting warband by id:', error);
            throw error;
        }
    }

    /**
     * Get warband by player ID
     * @param {number} playerId - Player ID
     * @returns {Promise<Object|null>} Warband object or null
     */
    async getByPlayerId(playerId) {
        const query = `SELECT * FROM warband WHERE player_id = $1 ORDER BY created_at DESC LIMIT 1`;
        
        try {
            const result = await this.pool.query(query, [playerId]);
            if (result.rows.length === 0) {
                return null;
            }
            return this._mapRowToObject(result.rows[0]);
        } catch (error) {
            console.error('[WarbandDAO] Error getting warband by player_id:', error);
            throw error;
        }
    }

    /**
     * Update warband
     * @param {number} id - Warband ID
     * @param {Object} updates - {name?, lead_id?, status?, last_event?}
     * @returns {Promise<Object|null>} Updated warband object or null
     */
    async update(id, updates) {
        const fields = [];
        const values = [];
        let paramIndex = 1;

        if (updates.name !== undefined) {
            fields.push(`name = $${paramIndex++}`);
            values.push(updates.name);
        }
        if (updates.lead_id !== undefined) {
            fields.push(`lead_id = $${paramIndex++}`);
            values.push(updates.lead_id);
        }
        if (updates.status !== undefined) {
            fields.push(`status = $${paramIndex++}`);
            values.push(updates.status);
        }
        if (updates.last_event !== undefined) {
            fields.push(`last_event = $${paramIndex++}`);
            values.push(updates.last_event);
        }

        if (fields.length === 0) {
            return await this.getById(id);
        }

        values.push(id);
        const query = `
            UPDATE warband
            SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP
            WHERE id = $${paramIndex}
            RETURNING *
        `;

        try {
            const result = await this.pool.query(query, values);
            if (result.rows.length === 0) {
                return null;
            }
            return this._mapRowToObject(result.rows[0]);
        } catch (error) {
            console.error('[WarbandDAO] Error updating warband:', error);
            throw error;
        }
    }

    /**
     * Delete warband by ID
     * @param {number} id - Warband ID
     * @returns {Promise<boolean>} True if deleted, false if not found
     */
    async delete(id) {
        const query = `DELETE FROM warband WHERE id = $1`;
        
        try {
            const result = await this.pool.query(query, [id]);
            return result.rowCount > 0;
        } catch (error) {
            console.error('[WarbandDAO] Error deleting warband:', error);
            throw error;
        }
    }

    /**
     * Map database row to object
     * @private
     */
    _mapRowToObject(row) {
        return {
            id: row.id,
            name: row.name,
            playerId: row.player_id,
            leadId: row.lead_id,
            status: row.status,
            lastEvent: row.last_event,
            createdAt: row.created_at,
            updatedAt: row.updated_at
        };
    }

    /**
     * Close database connection pool
     */
    async close() {
        await this.pool.end();
    }
}

module.exports = WarbandDAO;

