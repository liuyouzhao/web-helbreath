const { Pool } = require('pg');

/**
 * Check and report character positions in database
 */

const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'helbeathe',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres'
};

async function checkCharacterPositions() {
    const pool = new Pool(dbConfig);

    try {
        console.log('[Check] Checking character positions in database...\n');

        // Get map info
        const mapResult = await pool.query('SELECT * FROM maps WHERE name = $1', ['barrack']);
        if (mapResult.rows.length === 0) {
            console.log('Barrack map not found in database');
            return;
        }
        const map = mapResult.rows[0];
        console.log(`Map: ${map.name}`);
        console.log(`  Grid columns: ${map.grid_columns}, Grid rows: ${map.grid_rows}`);
        console.log(`  Max pixel X: ${map.grid_columns * 32}, Max pixel Y: ${map.grid_rows * 32}\n`);

        // Get all characters
        const charsResult = await pool.query(`
            SELECT id, name, x, y, map_name
            FROM characters
            ORDER BY id
        `);

        console.log(`Found ${charsResult.rows.length} characters:\n`);
        
        for (const char of charsResult.rows) {
            const gridX = Math.floor(char.x / 32);
            const gridY = Math.floor(char.y / 32);
            const isValidX = char.x >= 0 && char.x < map.grid_columns * 32;
            const isValidY = char.y >= 0 && char.y < map.grid_rows * 32;
            
            console.log(`Character: ${char.name} (ID: ${char.id})`);
            console.log(`  Pixel: (${char.x}, ${char.y})`);
            console.log(`  Grid: (${gridX}, ${gridY})`);
            console.log(`  Map: ${char.map_name || 'N/A'}`);
            console.log(`  Valid: X=${isValidX}, Y=${isValidY}`);
            
            if (!isValidX || !isValidY) {
                console.log(`  ⚠️  WARNING: Position out of bounds!`);
            }
            console.log('');
        }

    } catch (error) {
        console.error('[Check] Error:', error);
        throw error;
    } finally {
        await pool.end();
    }
}

// Run if called directly
if (require.main === module) {
    checkCharacterPositions()
        .then(() => {
            console.log('[Check] Done!');
            process.exit(0);
        })
        .catch((error) => {
            console.error('[Check] Failed:', error);
            process.exit(1);
        });
}

module.exports = checkCharacterPositions;

