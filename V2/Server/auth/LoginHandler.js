const crypto = require('crypto');
const { Pool } = require('pg');

/**
 * LoginHandler - Handles player authentication and character retrieval
 */
class LoginHandler {
    constructor(dbConfig = {}) {
        // Database connection pool
        this.pool = new Pool({
            host: dbConfig.host || 'localhost',
            port: dbConfig.port || 5432,
            database: dbConfig.database || 'helbeathe',
            user: dbConfig.user || 'postgres',
            password: dbConfig.password || 'postgres',
            max: 20, // Maximum number of clients in the pool
            idleTimeoutMillis: 30000,
            connectionTimeoutMillis: 2000,
        });

        // Handle pool errors
        this.pool.on('error', (err) => {
            console.error('[LoginHandler] Unexpected error on idle client', err);
        });
    }

    /**
     * Calculate MD5 hash of a string
     * @param {string} text - Text to hash
     * @returns {string} MD5 hash in hex format
     */
    md5(text) {
        return crypto.createHash('md5').update(text).digest('hex');
    }

    /**
     * Authenticate player and return all characters
     * @param {string} username - Username
     * @param {string} password - Plain text password
     * @returns {Promise<Object>} Login result with player info and characters
     */
    async authenticate(username, password) {
        try {
            // Calculate MD5 hash of password
            const passwordMd5 = this.md5(password);

            // Query player
            const playerQuery = `
                SELECT id, username, player_type, created_at, updated_at
                FROM players
                WHERE username = $1 AND password_md5 = $2
            `;
            const playerResult = await this.pool.query(playerQuery, [username, passwordMd5]);

            if (playerResult.rows.length === 0) {
                return {
                    success: false,
                    error: 'Invalid username or password'
                };
            }

            const player = playerResult.rows[0];

            // Query all characters for this player
            const charactersQuery = `
                SELECT 
                    id, player_id, name, type, gender, skin,
                    x, y, direction,
                    profile, location, guild_name, guild_guid, guild_rank,
                    mode,
                    level, exp, hp, max_hp, mp, max_mp, sp, max_sp,
                    str, int, vit, dex, mag, chr, luck,
                    map_name, items,
                    appr1, appr2, appr3, appr4, appr_color,
                    presv_attr_1, presv_attr_2, presv_attr_3, presv_attr_4,
                    presv_attr_5, presv_attr_6, presv_attr_7, presv_attr_8,
                    presv_attr_9, presv_attr_10, presv_attr_11, presv_attr_12,
                    presv_attr_13, presv_attr_14, presv_attr_15, presv_attr_16,
                    created_at, updated_at
                FROM characters
                WHERE player_id = $1
                ORDER BY created_at ASC
            `;
            const charactersResult = await this.pool.query(charactersQuery, [player.id]);

            // Convert database rows to character objects
            const characters = charactersResult.rows.map(row => ({
                id: row.id,
                playerId: row.player_id,
                name: row.name,
                type: row.type,
                gender: row.gender,
                skin: row.skin,
                x: row.x,
                y: row.y,
                direction: row.direction,
                profile: row.profile,
                location: row.location,
                guildName: row.guild_name,
                guildGUID: row.guild_guid,
                guildRank: row.guild_rank,
                mode: row.mode,
                level: row.level,
                exp: row.exp,
                hp: row.hp,
                maxHp: row.max_hp,
                mp: row.mp,
                maxMp: row.max_mp,
                sp: row.sp,
                maxSp: row.max_sp,
                str: row.str,
                int: row.int,
                vit: row.vit,
                dex: row.dex,
                mag: row.mag,
                chr: row.chr,
                luck: row.luck,
                mapName: row.map_name,
                items: row.items,
                appr1: row.appr1,
                appr2: row.appr2,
                appr3: row.appr3,
                appr4: row.appr4,
                apprColor: row.appr_color,
                presvAttr: [
                    row.presv_attr_1, row.presv_attr_2, row.presv_attr_3, row.presv_attr_4,
                    row.presv_attr_5, row.presv_attr_6, row.presv_attr_7, row.presv_attr_8,
                    row.presv_attr_9, row.presv_attr_10, row.presv_attr_11, row.presv_attr_12,
                    row.presv_attr_13, row.presv_attr_14, row.presv_attr_15, row.presv_attr_16
                ],
                createdAt: row.created_at,
                updatedAt: row.updated_at
            }));

            return {
                success: true,
                player: {
                    id: player.id,
                    username: player.username,
                    playerType: player.player_type,
                    createdAt: player.created_at,
                    updatedAt: player.updated_at
                },
                characters: characters
            };
        } catch (error) {
            console.error('[LoginHandler] Authentication error:', error);
            return {
                success: false,
                error: 'Database error during authentication'
            };
        }
    }

    /**
     * Get character by ID (without authentication)
     * @param {number} characterId - Character ID
     * @returns {Promise<Object|null>} Character data or null if not found
     */
    async getCharacterById(characterId) {
        try {
            const characterQuery = `
                SELECT 
                    id, player_id, name, type, gender, skin,
                    x, y, direction,
                    profile, location, guild_name, guild_guid, guild_rank,
                    mode,
                    level, exp, hp, max_hp, mp, max_mp, sp, max_sp,
                    str, int, vit, dex, mag, chr, luck,
                    map_name, items,
                    appr1, appr2, appr3, appr4, appr_color,
                    presv_attr_1, presv_attr_2, presv_attr_3, presv_attr_4,
                    presv_attr_5, presv_attr_6, presv_attr_7, presv_attr_8,
                    presv_attr_9, presv_attr_10, presv_attr_11, presv_attr_12,
                    presv_attr_13, presv_attr_14, presv_attr_15, presv_attr_16,
                    created_at, updated_at
                FROM characters
                WHERE id = $1
            `;
            const result = await this.pool.query(characterQuery, [characterId]);
            
            if (result.rows.length === 0) {
                return null;
            }
            
            const row = result.rows[0];
            return {
                id: row.id,
                playerId: row.player_id,
                name: row.name,
                type: row.type,
                gender: row.gender,
                skin: row.skin,
                x: row.x,
                y: row.y,
                direction: row.direction,
                profile: row.profile,
                location: row.location,
                guildName: row.guild_name,
                guildGUID: row.guild_guid,
                guildRank: row.guild_rank,
                mode: row.mode,
                level: row.level,
                exp: row.exp,
                hp: row.hp,
                maxHp: row.max_hp,
                mp: row.mp,
                maxMp: row.max_mp,
                sp: row.sp,
                maxSp: row.max_sp,
                str: row.str,
                int: row.int,
                vit: row.vit,
                dex: row.dex,
                mag: row.mag,
                chr: row.chr,
                luck: row.luck,
                mapName: row.map_name,
                items: row.items || [],
                appr1: row.appr1,
                appr2: row.appr2,
                appr3: row.appr3,
                appr4: row.appr4,
                apprColor: row.appr_color,
                presvAttr: [
                    row.presv_attr_1, row.presv_attr_2, row.presv_attr_3, row.presv_attr_4,
                    row.presv_attr_5, row.presv_attr_6, row.presv_attr_7, row.presv_attr_8,
                    row.presv_attr_9, row.presv_attr_10, row.presv_attr_11, row.presv_attr_12,
                    row.presv_attr_13, row.presv_attr_14, row.presv_attr_15, row.presv_attr_16
                ],
                createdAt: row.created_at,
                updatedAt: row.updated_at
            };
        } catch (error) {
            console.error('[LoginHandler] Error getting character:', error);
            return null;
        }
    }

    /**
     * Get all characters for a player by username
     * @param {string} username - Username
     * @returns {Promise<Array>} Array of character objects
     */
    async getPlayerCharacters(username) {
        try {
            // First get player ID
            const playerQuery = `SELECT id FROM players WHERE username = $1`;
            const playerResult = await this.pool.query(playerQuery, [username]);
            
            if (playerResult.rows.length === 0) {
                return [];
            }
            
            const playerId = playerResult.rows[0].id;
            
            // Query all characters for this player
            const charactersQuery = `
                SELECT id, player_id, name
                FROM characters
                WHERE player_id = $1
                ORDER BY created_at ASC
            `;
            const charactersResult = await this.pool.query(charactersQuery, [playerId]);
            
            return charactersResult.rows.map(row => ({
                id: row.id,
                playerId: row.player_id,
                name: row.name
            }));
        } catch (error) {
            console.error('[LoginHandler] Error getting player characters:', error);
            return [];
        }
    }

    /**
     * Get all characters with full data for a player by username
     * @param {string} username - Username
     * @returns {Promise<Array>} Array of full character objects
     */
    async getAllPlayerCharacters(username) {
        try {
            // First get player ID
            const playerQuery = `SELECT id FROM players WHERE username = $1`;
            const playerResult = await this.pool.query(playerQuery, [username]);
            
            if (playerResult.rows.length === 0) {
                return [];
            }
            
            const playerId = playerResult.rows[0].id;
            
            // Query all characters with full data
            const charactersQuery = `
                SELECT 
                    id, player_id, name, type, gender, skin,
                    x, y, direction,
                    profile, location, guild_name, guild_guid, guild_rank,
                    mode,
                    level, exp, hp, max_hp, mp, max_mp, sp, max_sp,
                    str, int, vit, dex, mag, chr, luck,
                    map_name, items,
                    appr1, appr2, appr3, appr4, appr_color,
                    presv_attr_1, presv_attr_2, presv_attr_3, presv_attr_4,
                    presv_attr_5, presv_attr_6, presv_attr_7, presv_attr_8,
                    presv_attr_9, presv_attr_10, presv_attr_11, presv_attr_12,
                    presv_attr_13, presv_attr_14, presv_attr_15, presv_attr_16,
                    created_at, updated_at
                FROM characters
                WHERE player_id = $1
                ORDER BY created_at ASC
            `;
            const charactersResult = await this.pool.query(charactersQuery, [playerId]);
            
            // Convert database rows to character objects
            return charactersResult.rows.map(row => ({
                id: row.id,
                playerId: row.player_id,
                name: row.name,
                type: row.type,
                gender: row.gender,
                skin: row.skin,
                x: row.x,
                y: row.y,
                direction: row.direction,
                profile: row.profile,
                location: row.location,
                guildName: row.guild_name,
                guildGUID: row.guild_guid,
                guildRank: row.guild_rank,
                mode: row.mode,
                level: row.level,
                exp: row.exp,
                hp: row.hp,
                maxHp: row.max_hp,
                mp: row.mp,
                maxMp: row.max_mp,
                sp: row.sp,
                maxSp: row.max_sp,
                str: row.str,
                int: row.int,
                vit: row.vit,
                dex: row.dex,
                mag: row.mag,
                chr: row.chr,
                luck: row.luck,
                mapName: row.map_name,
                items: row.items || [],
                appr1: row.appr1,
                appr2: row.appr2,
                appr3: row.appr3,
                appr4: row.appr4,
                apprColor: row.appr_color,
                presvAttr: [
                    row.presv_attr_1, row.presv_attr_2, row.presv_attr_3, row.presv_attr_4,
                    row.presv_attr_5, row.presv_attr_6, row.presv_attr_7, row.presv_attr_8,
                    row.presv_attr_9, row.presv_attr_10, row.presv_attr_11, row.presv_attr_12,
                    row.presv_attr_13, row.presv_attr_14, row.presv_attr_15, row.presv_attr_16
                ],
                createdAt: row.created_at,
                updatedAt: row.updated_at
            }));
        } catch (error) {
            console.error('[LoginHandler] Error getting all player characters:', error);
            return [];
        }
    }

    /**
     * Close database connection pool
     */
    async close() {
        await this.pool.end();
    }
}

module.exports = LoginHandler;



