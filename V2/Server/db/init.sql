-- Enable TimescaleDB extension
CREATE EXTENSION IF NOT EXISTS timescaledb;

-- Player table
CREATE TABLE IF NOT EXISTS players (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_md5 VARCHAR(32) NOT NULL,
    player_type VARCHAR(20) NOT NULL DEFAULT 'NORMAL', -- 'NORMAL', 'GM', etc.
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Character table
CREATE TABLE IF NOT EXISTS characters (
    id SERIAL PRIMARY KEY,
    player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    name VARCHAR(50) NOT NULL,
    type VARCHAR(20) NOT NULL DEFAULT 'player', -- 'player' or 'npc'
    gender VARCHAR(10) NOT NULL, -- 'male' or 'female'
    skin VARCHAR(10) NOT NULL, -- 'black', 'white', 'yellow'
    
    -- Position
    x INTEGER DEFAULT 0,
    y INTEGER DEFAULT 0,
    direction INTEGER DEFAULT 4, -- 0-7 (8 directions)
    
    -- Guild info
    profile TEXT DEFAULT '',
    location VARCHAR(100) DEFAULT '',
    guild_name VARCHAR(50) DEFAULT 'NONE',
    guild_guid INTEGER DEFAULT -1,
    guild_rank INTEGER DEFAULT -1,
    
    -- Mode
    mode VARCHAR(20) DEFAULT 'idle', -- 'idle', 'walking', 'running', 'attacking', 'casting', 'dying', 'dead'
    
    -- Stats
    level INTEGER DEFAULT 1,
    exp BIGINT DEFAULT 0,
    hp INTEGER DEFAULT 100,
    max_hp INTEGER DEFAULT 100,
    mp INTEGER DEFAULT 50,
    max_mp INTEGER DEFAULT 50,
    sp INTEGER DEFAULT 50,
    max_sp INTEGER DEFAULT 50,
    
    -- Attributes
    str INTEGER DEFAULT 10,
    int INTEGER DEFAULT 10,
    vit INTEGER DEFAULT 10,
    dex INTEGER DEFAULT 10,
    mag INTEGER DEFAULT 10,
    chr INTEGER DEFAULT 10,
    luck INTEGER DEFAULT 10,
    
    -- Additional data
    map_name VARCHAR(100) DEFAULT '',
    items JSONB DEFAULT '[]'::jsonb,
    
    -- Appearance values (bitfields encoding equipment)
    appr1 INTEGER DEFAULT 0,
    appr2 INTEGER DEFAULT 0,
    appr3 INTEGER DEFAULT 0,
    appr4 INTEGER DEFAULT 0,
    appr_color INTEGER DEFAULT 0,
    
    -- Reserved attributes (16 slots)
    presv_attr_1 INTEGER DEFAULT 0,
    presv_attr_2 INTEGER DEFAULT 0,
    presv_attr_3 INTEGER DEFAULT 0,
    presv_attr_4 INTEGER DEFAULT 0,
    presv_attr_5 INTEGER DEFAULT 0,
    presv_attr_6 INTEGER DEFAULT 0,
    presv_attr_7 INTEGER DEFAULT 0,
    presv_attr_8 INTEGER DEFAULT 0,
    presv_attr_9 INTEGER DEFAULT 0,
    presv_attr_10 INTEGER DEFAULT 0,
    presv_attr_11 INTEGER DEFAULT 0,
    presv_attr_12 INTEGER DEFAULT 0,
    presv_attr_13 INTEGER DEFAULT 0,
    presv_attr_14 INTEGER DEFAULT 0,
    presv_attr_15 INTEGER DEFAULT 0,
    presv_attr_16 INTEGER DEFAULT 0,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on player_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_characters_player_id ON characters(player_id);

-- Create index on name for faster lookups
CREATE INDEX IF NOT EXISTS idx_characters_name ON characters(name);

-- Create index on map_name for faster lookups
CREATE INDEX IF NOT EXISTS idx_characters_map_name ON characters(map_name);

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger to auto-update updated_at
CREATE TRIGGER update_players_updated_at BEFORE UPDATE ON players
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_characters_updated_at BEFORE UPDATE ON characters
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert GMPlayer account (username: master, password: master)
-- MD5 hash of 'master' is: 827ccb0eea8a706c4c34a16891f84e7b
INSERT INTO players (username, password_md5, player_type) 
VALUES ('master', '827ccb0eea8a706c4c34a16891f84e7b', 'GM')
ON CONFLICT (username) DO NOTHING;

-- Create a default character for GMPlayer
-- Get the player_id for 'master' and create a character
DO $$
DECLARE
    master_player_id INTEGER;
BEGIN
    SELECT id INTO master_player_id FROM players WHERE username = 'master';
    
    IF master_player_id IS NOT NULL THEN
        INSERT INTO characters (
            player_id, name, type, gender, skin,
            x, y, direction, mode,
            level, hp, max_hp, mp, max_mp, sp, max_sp,
            str, int, vit, dex, mag, chr, luck,
            map_name, appr1, appr2, appr3, appr4, appr_color
        ) VALUES (
            master_player_id,
            'GMCharacter',
            'player',
            'male',
            'white',
            150 * 32, -- Starting position in pixels
            150 * 32,
            4, -- direction (down)
            'idle',
            1,
            100,
            100,
            50,
            50,
            50,
            50,
            10, 10, 10, 10, 10, 10, 10, -- attributes
            'ARESDEN',
            -- appearance: appr1 (hair style + color), appr2 (mode), appr3 (weapon), appr4 (shield), appr_color
            -- appr1: hair style (bits 8-15) + hair color (bits 4-7)
            -- Example: hair style 1, hair color 0 = 0x0100
            256, -- appr1: hair style 1, hair color 0
            0,   -- appr2: mode (0 = peaceful)
            1,   -- appr3: weapon (1 = basic sword)
            0,   -- appr4: shield (0 = no shield)
            0    -- appr_color: color tint
        )
        ON CONFLICT DO NOTHING;
    END IF;
END $$;



