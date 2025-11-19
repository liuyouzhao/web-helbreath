const { Pool } = require('pg');

/**
 * Characters in Warband Data Access Object
 * Handles database operations for characters_in_warband table
 */
class CharactersInWarbandDAO {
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
            console.error('[CharactersInWarbandDAO] Database pool error:', err);
        });
    }

    /**
     * Add a character to a warband
     * @param {number} warbandId - Warband ID
     * @param {number} characterId - Character ID
     * @returns {Promise<Object>} Created relationship object
     */
    async addCharacter(warbandId, characterId) {
        const query = `
            INSERT INTO characters_in_warband (warband_id, character_id)
            VALUES ($1, $2)
            ON CONFLICT (warband_id, character_id) DO NOTHING
            RETURNING *
        `;
        
        try {
            const result = await this.pool.query(query, [warbandId, characterId]);
            if (result.rows.length === 0) {
                // Already exists, return existing record
                return await this.getByWarbandAndCharacter(warbandId, characterId);
            }
            return this._mapRowToObject(result.rows[0]);
        } catch (error) {
            console.error('[CharactersInWarbandDAO] Error adding character to warband:', error);
            throw error;
        }
    }

    /**
     * Remove a character from a warband
     * @param {number} warbandId - Warband ID
     * @param {number} characterId - Character ID
     * @returns {Promise<boolean>} True if removed, false if not found
     */
    async removeCharacter(warbandId, characterId) {
        const query = `
            DELETE FROM characters_in_warband
            WHERE warband_id = $1 AND character_id = $2
        `;
        
        try {
            const result = await this.pool.query(query, [warbandId, characterId]);
            return result.rowCount > 0;
        } catch (error) {
            console.error('[CharactersInWarbandDAO] Error removing character from warband:', error);
            throw error;
        }
    }

    /**
     * Get all characters in a warband
     * @param {number} warbandId - Warband ID
     * @returns {Promise<Array>} Array of character IDs
     */
    async getCharactersByWarbandId(warbandId) {
        const query = `
            SELECT character_id
            FROM characters_in_warband
            WHERE warband_id = $1
            ORDER BY created_at ASC
        `;
        
        try {
            const result = await this.pool.query(query, [warbandId]);
            return result.rows.map(row => row.character_id);
        } catch (error) {
            console.error('[CharactersInWarbandDAO] Error getting characters by warband_id:', error);
            throw error;
        }
    }

    /**
     * Get all warbands for a character
     * @param {number} characterId - Character ID
     * @returns {Promise<Array>} Array of warband IDs
     */
    async getWarbandsByCharacterId(characterId) {
        const query = `
            SELECT warband_id
            FROM characters_in_warband
            WHERE character_id = $1
        `;
        
        try {
            const result = await this.pool.query(query, [characterId]);
            return result.rows.map(row => row.warband_id);
        } catch (error) {
            console.error('[CharactersInWarbandDAO] Error getting warbands by character_id:', error);
            throw error;
        }
    }

    /**
     * Get relationship by warband and character
     * @param {number} warbandId - Warband ID
     * @param {number} characterId - Character ID
     * @returns {Promise<Object|null>} Relationship object or null
     */
    async getByWarbandAndCharacter(warbandId, characterId) {
        const query = `
            SELECT * FROM characters_in_warband
            WHERE warband_id = $1 AND character_id = $2
        `;
        
        try {
            const result = await this.pool.query(query, [warbandId, characterId]);
            if (result.rows.length === 0) {
                return null;
            }
            return this._mapRowToObject(result.rows[0]);
        } catch (error) {
            console.error('[CharactersInWarbandDAO] Error getting relationship:', error);
            throw error;
        }
    }

    /**
     * Remove all characters from a warband
     * @param {number} warbandId - Warband ID
     * @returns {Promise<number>} Number of removed relationships
     */
    async removeAllCharacters(warbandId) {
        const query = `
            DELETE FROM characters_in_warband
            WHERE warband_id = $1
        `;
        
        try {
            const result = await this.pool.query(query, [warbandId]);
            return result.rowCount;
        } catch (error) {
            console.error('[CharactersInWarbandDAO] Error removing all characters:', error);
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
            warbandId: row.warband_id,
            characterId: row.character_id,
            createdAt: row.created_at
        };
    }

    /**
     * Close database connection pool
     */
    async close() {
        await this.pool.end();
    }
}

module.exports = CharactersInWarbandDAO;

