const { Pool } = require('pg');
const path = require('path');
const { AMDLoader } = require('../utils/AMDLoader');

/**
 * Setup test data for warband system
 * - Creates GM_Warband with all characters
 * - Inserts barrack map
 * - Places all characters in barrack map at walkable positions
 */

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'helbeathe',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres'
};

async function setupTestData() {
    const pool = new Pool(dbConfig);
    const amdLoader = new AMDLoader();

    try {
        console.log('[Setup] Starting test data setup...');

        // Load map file to find walkable positions
        const mapPath = path.join(__dirname, '..', 'resources', 'map', 'arebrk11.amd');
        const mapData = await amdLoader.loadAMDFile(mapPath);
        console.log(`[Setup] Loaded map: ${mapData.name}, Size: ${mapData.width}x${mapData.height}`);

        // Find all walkable positions
        const walkablePositions = [];
        for (let y = 0; y < mapData.height; y++) {
            for (let x = 0; x < mapData.width; x++) {
                const tile = mapData.getTile(x, y);
                if (tile && tile.isMoveAllowed) {
                    walkablePositions.push({ x, y });
                }
            }
        }
        console.log(`[Setup] Found ${walkablePositions.length} walkable positions`);

        if (walkablePositions.length === 0) {
            throw new Error('No walkable positions found in map!');
        }

        // Get all characters
        const charactersResult = await pool.query('SELECT id FROM characters ORDER BY id');
        const characterIds = charactersResult.rows.map(row => row.id);
        console.log(`[Setup] Found ${characterIds.length} characters`);

        if (characterIds.length === 0) {
            throw new Error('No characters found in database!');
        }

        // Get or create player (use master player or first player)
        const playerResult = await pool.query('SELECT id FROM players ORDER BY id LIMIT 1');
        if (playerResult.rows.length === 0) {
            throw new Error('No players found in database!');
        }
        const playerId = playerResult.rows[0].id;
        console.log(`[Setup] Using player ID: ${playerId}`);

        // Get first character as lead
        const leadId = characterIds[0];
        console.log(`[Setup] Using character ${leadId} as lead`);

        // Insert or update barrack map
        const mapName = 'barrack';
        const mapInsertResult = await pool.query(`
            INSERT INTO maps (name, grid_columns, grid_rows, pak_file_name)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (name) DO UPDATE
            SET grid_columns = EXCLUDED.grid_columns,
                grid_rows = EXCLUDED.grid_rows,
                pak_file_name = EXCLUDED.pak_file_name
            RETURNING id
        `, [mapName, mapData.width, mapData.height, 'arebrk11.amd']);
        const mapId = mapInsertResult.rows[0].id;
        console.log(`[Setup] Map '${mapName}' ID: ${mapId}`);

        // Create or update warband
        const warbandResult = await pool.query(`
            INSERT INTO warband (name, player_id, lead_id, status, last_event)
            VALUES ($1, $2, $3, $4, $5)
            ON CONFLICT DO NOTHING
            RETURNING id
        `, ['GM_Warband', playerId, leadId, 'assembled', null]);

        let warbandId;
        if (warbandResult.rows.length > 0) {
            warbandId = warbandResult.rows[0].id;
            console.log(`[Setup] Created new warband ID: ${warbandId}`);
        } else {
            // Update existing warband
            const updateResult = await pool.query(`
                UPDATE warband
                SET name = $1, lead_id = $2, status = $3, last_event = $4
                WHERE player_id = $5 AND name = $1
                RETURNING id
            `, ['GM_Warband', leadId, 'assembled', null, playerId]);
            if (updateResult.rows.length > 0) {
                warbandId = updateResult.rows[0].id;
                console.log(`[Setup] Updated existing warband ID: ${warbandId}`);
            } else {
                // Get existing warband
                const getResult = await pool.query(`
                    SELECT id FROM warband WHERE player_id = $1 AND name = $2
                `, [playerId, 'GM_Warband']);
                if (getResult.rows.length > 0) {
                    warbandId = getResult.rows[0].id;
                    console.log(`[Setup] Found existing warband ID: ${warbandId}`);
                } else {
                    throw new Error('Failed to create or find warband');
                }
            }
        }

        // Clear existing characters_in_warband for this warband
        await pool.query('DELETE FROM characters_in_warband WHERE warband_id = $1', [warbandId]);
        console.log(`[Setup] Cleared existing characters_in_warband`);

        // Add all characters to warband
        for (const characterId of characterIds) {
            await pool.query(`
                INSERT INTO characters_in_warband (warband_id, character_id)
                VALUES ($1, $2)
                ON CONFLICT (warband_id, character_id) DO NOTHING
            `, [warbandId, characterId]);
        }
        console.log(`[Setup] Added ${characterIds.length} characters to warband`);

        // Clear existing character_maps for barrack map
        await pool.query('DELETE FROM character_maps WHERE map_id = $1', [mapId]);
        console.log(`[Setup] Cleared existing character_maps for barrack`);

        // Place all characters in barrack map at walkable positions
        // Distribute characters evenly across walkable positions
        // NOTE: Database stores GRID coordinates, not pixel coordinates!
        for (let i = 0; i < characterIds.length; i++) {
            const characterId = characterIds[i];
            const position = walkablePositions[i % walkablePositions.length];
            
            // Store grid coordinates directly (not pixel coordinates)
            const gridX = position.x;
            const gridY = position.y;

            // Update character position in database (grid coordinates)
            await pool.query(`
                UPDATE characters
                SET x = $1, y = $2, map_name = $3
                WHERE id = $4
            `, [gridX, gridY, mapName, characterId]);

            // Add character to map
            await pool.query(`
                INSERT INTO character_maps (map_id, character_id)
                VALUES ($1, $2)
                ON CONFLICT (map_id, character_id) DO NOTHING
            `, [mapId, characterId]);
        }
        console.log(`[Setup] Placed ${characterIds.length} characters in barrack map`);

        // Update lead character position (place at center of walkable area)
        const centerIndex = Math.floor(walkablePositions.length / 2);
        const centerPos = walkablePositions[centerIndex];
        const centerGridX = centerPos.x;
        const centerGridY = centerPos.y;
        await pool.query(`
            UPDATE characters
            SET x = $1, y = $2, map_name = $3
            WHERE id = $4
        `, [centerGridX, centerGridY, mapName, leadId]);
        console.log(`[Setup] Updated lead character position to grid (${centerGridX}, ${centerGridY})`);

        console.log('[Setup] Test data setup completed successfully!');
        console.log(`[Setup] Summary:`);
        console.log(`  - Warband: GM_Warband (ID: ${warbandId})`);
        console.log(`  - Lead Character: ${leadId}`);
        console.log(`  - Characters in warband: ${characterIds.length}`);
        console.log(`  - Map: ${mapName} (ID: ${mapId})`);
        console.log(`  - Characters in map: ${characterIds.length}`);

    } catch (error) {
        console.error('[Setup] Error setting up test data:', error);
        throw error;
    } finally {
        await pool.end();
    }
}

// Run if called directly
if (require.main === module) {
    setupTestData()
        .then(() => {
            console.log('[Setup] Done!');
            process.exit(0);
        })
        .catch((error) => {
            console.error('[Setup] Failed:', error);
            process.exit(1);
        });
}

module.exports = setupTestData;

