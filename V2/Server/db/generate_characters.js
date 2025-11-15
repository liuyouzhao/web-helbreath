const { Pool } = require('pg');
const CharacterRandomGenerator = require('../CharacterRandomGenerator');

// Database configuration
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    database: process.env.DB_NAME || 'helbeathe',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres'
};

const pool = new Pool(dbConfig);

const characterGenerator = new CharacterRandomGenerator();

// Grid configuration
const GRID_SIZE = 32;
const GRID_NUM_X = 512;
const GRID_NUM_Y = 512;

// Generate random grid position
function randomGridPosition() {
    const gridX = Math.floor(Math.random() * GRID_NUM_X);
    const gridY = Math.floor(Math.random() * GRID_NUM_Y);
    return {
        gridX,
        gridY,
        x: gridX * GRID_SIZE,
        y: gridY * GRID_SIZE
    };
}

// Generate random character stats
function randomStats() {
    return {
        level: Math.floor(Math.random() * 50) + 1, // Level 1-50
        exp: Math.floor(Math.random() * 1000000),
        hp: Math.floor(Math.random() * 500) + 100, // 100-600
        max_hp: Math.floor(Math.random() * 500) + 100,
        mp: Math.floor(Math.random() * 300) + 50, // 50-350
        max_mp: Math.floor(Math.random() * 300) + 50,
        sp: Math.floor(Math.random() * 200) + 50, // 50-250
        max_sp: Math.floor(Math.random() * 200) + 50,
        str: Math.floor(Math.random() * 50) + 10, // 10-60
        int: Math.floor(Math.random() * 50) + 10,
        vit: Math.floor(Math.random() * 50) + 10,
        dex: Math.floor(Math.random() * 50) + 10,
        mag: Math.floor(Math.random() * 50) + 10,
        chr: Math.floor(Math.random() * 50) + 10,
        luck: Math.floor(Math.random() * 50) + 10
    };
}

async function generateCharacters() {
    try {
        // Get master player ID
        const playerResult = await pool.query('SELECT id FROM players WHERE username = $1', ['master']);
        if (playerResult.rows.length === 0) {
            console.error('Master player not found!');
            process.exit(1);
        }
        const masterPlayerId = playerResult.rows[0].id;
        
        console.log(`Generating characters for player ID: ${masterPlayerId}`);
        
        // Generate 50 characters with full equipment
        const characters = [];
        for (let i = 0; i < 50; i++) {
            const config = characterGenerator.generateRandomCharacter({ fullEquipment: true });
            const pos = randomGridPosition();
            const stats = randomStats();
            
            characters.push({
                player_id: masterPlayerId,
                name: `Character_${i + 1}`,
                type: 'player',
                gender: config.gender,
                skin: config.skin,
                x: pos.x,
                y: pos.y,
                direction: Math.floor(Math.random() * 8), // Random direction
                mode: 'idle',
                level: stats.level,
                exp: stats.exp,
                hp: stats.hp,
                max_hp: stats.max_hp,
                mp: stats.mp,
                max_mp: stats.max_mp,
                sp: stats.sp,
                max_sp: stats.max_sp,
                str: stats.str,
                int: stats.int,
                vit: stats.vit,
                dex: stats.dex,
                mag: stats.mag,
                chr: stats.chr,
                luck: stats.luck,
                map_name: 'ARESDEN',
                appr1: config.appr1,
                appr2: config.appr2,
                appr3: config.appr3,
                appr4: config.appr4,
                appr_color: config.apprColor
            });
        }
        
        // Insert characters in batch
        const insertQuery = `
            INSERT INTO characters (
                player_id, name, type, gender, skin,
                x, y, direction, mode,
                level, exp, hp, max_hp, mp, max_mp, sp, max_sp,
                str, int, vit, dex, mag, chr, luck,
                map_name, appr1, appr2, appr3, appr4, appr_color
            ) VALUES (
                $1, $2, $3, $4, $5,
                $6, $7, $8, $9,
                $10, $11, $12, $13, $14, $15, $16, $17,
                $18, $19, $20, $21, $22, $23, $24,
                $25, $26, $27, $28, $29, $30
            )
        `;
        
        let inserted = 0;
        for (const char of characters) {
            try {
                await pool.query(insertQuery, [
                    char.player_id, char.name, char.type, char.gender, char.skin,
                    char.x, char.y, char.direction, char.mode,
                    char.level, char.exp, char.hp, char.max_hp, char.mp, char.max_mp, char.sp, char.max_sp,
                    char.str, char.int, char.vit, char.dex, char.mag, char.chr, char.luck,
                    char.map_name, char.appr1, char.appr2, char.appr3, char.appr4, char.appr_color
                ]);
                inserted++;
            } catch (error) {
                console.error(`Failed to insert character ${char.name}:`, error.message);
            }
        }
        
        console.log(`Successfully generated ${inserted} characters!`);
        
    } catch (error) {
        console.error('Error generating characters:', error);
        process.exit(1);
    } finally {
        await pool.end();
    }
}

generateCharacters();

