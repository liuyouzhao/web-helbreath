-- Migration: v2_add_player_status_field.sql
-- Description: Add status field to players table to track player status (ONLINE, OFFLINE, BLOCKED, etc.)
-- Created: 2024

-- Add status column to players table
ALTER TABLE players 
ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'OFFLINE';

-- Add check constraint to ensure status values are valid
ALTER TABLE players 
ADD CONSTRAINT check_player_status 
CHECK (status IN ('ONLINE', 'OFFLINE', 'BLOCKED', 'AWAY', 'BUSY'));

-- Create index on status for faster lookups
CREATE INDEX IF NOT EXISTS idx_players_status ON players(status);

-- Update existing players to have OFFLINE status (if they don't have one already)
UPDATE players SET status = 'OFFLINE' WHERE status IS NULL;

