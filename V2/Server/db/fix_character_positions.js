const { Pool } = require('pg');

// Database configuration
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'helbeathe',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres'
};

const pool = new Pool(dbConfig);

const GRID_SIZE = 32;

/**
 * Fix character positions in database
 * Converts pixel coordinates to grid coordinates
 */
async function fixCharacterPositions() {
    try {
        console.log('Fetching all characters...');
        
        // Get all characters
        const result = await pool.query('SELECT id, x, y FROM characters');
        const characters = result.rows;
        
        console.log(`Found ${characters.length} characters`);
        
        let updated = 0;
        let skipped = 0;
        
        for (const char of characters) {
            // Check if x and y are pixel coordinates (likely > 32)
            // If they're already grid coordinates (< 500), skip
            if (char.x < 500 && char.y < 500) {
                // Already grid coordinates, skip
                skipped++;
                continue;
            }
            
            // Convert pixel coordinates to grid coordinates
            const gridX = Math.floor(char.x / GRID_SIZE);
            const gridY = Math.floor(char.y / GRID_SIZE);
            
            // Update database
            await pool.query(
                'UPDATE characters SET x = $1, y = $2 WHERE id = $3',
                [gridX, gridY, char.id]
            );
            
            updated++;
            console.log(`Updated character ${char.id}: (${char.x}, ${char.y}) -> (${gridX}, ${gridY})`);
        }
        
        console.log(`\nDone! Updated ${updated} characters, skipped ${skipped} characters`);
        
    } catch (error) {
        console.error('Error fixing character positions:', error);
        process.exit(1);
    } finally {
        await pool.end();
    }
}

fixCharacterPositions();

