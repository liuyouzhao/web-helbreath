-- Migration: v1_add_maps_and_character_maps_tables.sql
-- Description: Add maps table and character_maps relationship table
-- Created: 2024

-- Map table
CREATE TABLE IF NOT EXISTS maps (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    grid_columns INTEGER NOT NULL DEFAULT 500,
    grid_rows INTEGER NOT NULL DEFAULT 500,
    pak_file_name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on name for faster lookups
CREATE INDEX IF NOT EXISTS idx_maps_name ON maps(name);

-- Trigger to auto-update updated_at for maps
CREATE TRIGGER update_maps_updated_at BEFORE UPDATE ON maps
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Character-Map relationship table (many-to-many)
CREATE TABLE IF NOT EXISTS character_maps (
    id SERIAL PRIMARY KEY,
    map_id INTEGER NOT NULL REFERENCES maps(id) ON DELETE CASCADE,
    character_id INTEGER NOT NULL REFERENCES characters(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(map_id, character_id)
);

-- Create indexes for faster lookups
CREATE INDEX IF NOT EXISTS idx_character_maps_map_id ON character_maps(map_id);
CREATE INDEX IF NOT EXISTS idx_character_maps_character_id ON character_maps(character_id);

-- Insert default map
INSERT INTO maps (name, grid_columns, grid_rows, pak_file_name)
VALUES ('ARESDEN', 500, 500, 'ARESDEN.pak')
ON CONFLICT (name) DO NOTHING;

