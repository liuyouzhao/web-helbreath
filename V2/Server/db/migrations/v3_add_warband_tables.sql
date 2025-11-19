-- Migration: v3_add_warband_tables.sql
-- Description: Add warband table and characters_in_warband relationship table
-- Created: 2024

-- Warband table
CREATE TABLE IF NOT EXISTS warband (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    player_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
    lead_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL DEFAULT 'assembled', -- 'assembled', 'disbanded', etc.
    last_event TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_warband_player_id ON warband(player_id);
CREATE INDEX IF NOT EXISTS idx_warband_lead_id ON warband(lead_id);
CREATE INDEX IF NOT EXISTS idx_warband_status ON warband(status);

-- Trigger to auto-update updated_at for warband
CREATE TRIGGER update_warband_updated_at BEFORE UPDATE ON warband
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Characters in Warband relationship table (many-to-many)
CREATE TABLE IF NOT EXISTS characters_in_warband (
    id SERIAL PRIMARY KEY,
    warband_id INTEGER NOT NULL REFERENCES warband(id) ON DELETE CASCADE,
    character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(warband_id, character_id)
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_characters_in_warband_warband_id ON characters_in_warband(warband_id);
CREATE INDEX IF NOT EXISTS idx_characters_in_warband_character_id ON characters_in_warband(character_id);

