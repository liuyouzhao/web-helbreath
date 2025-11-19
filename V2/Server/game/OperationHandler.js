/**
 * OperationHandler - Handles client operations (mc - mouse click)
 * Protocol format:
 * - 2 bytes: "op" (operation tag)
 * - 2 bytes: operation_type ("mc" for mouse click)
 * - 4 bytes: grid_x (little-endian)
 * - 4 bytes: grid_y (little-endian)
 */
class OperationHandler {
    constructor(world, playerManager) {
        this.world = world;
        this.playerManager = playerManager;
    }
    
    /**
     * Parse operation packet from binary buffer
     * @param {Buffer} buffer - Binary buffer
     * @param {string} playerId - Player ID from WebSocket connection
     * @returns {Object|null} Parsed operation or null if invalid
     */
    parseOperation(buffer, playerId) {
        if (buffer.length < 4) {
            return null; // Too short
        }
        
        // Read operation tag (2 bytes, ASCII)
        const tag = buffer.toString('ascii', 0, 2);
        if (tag !== 'op') {
            return null; // Invalid tag
        }
        
        // Read operation_type (2 bytes, ASCII)
        const operationType = buffer.toString('ascii', 2, 4);
        
        if (operationType === 'mc') {
            // Mouse click - need grid coordinates
            if (buffer.length < 12) {
                return null; // Too short for mc (need 2+2+4+4 = 12 bytes)
            }
            const gridX = buffer.readUInt32LE(4);
            const gridY = buffer.readUInt32LE(8);
            
            return {
                playerId,
                type: 'mc',
                gridX,
                gridY
            };
        }
        
        return null; // Unknown operation type
    }
    
    /**
     * Handle mouse click operation
     * Similar to GameWorld - just set target and let GameWorld._updateMovement handle the rest
     * @param {string} playerId - Player ID
     * @param {number} gridX - Target grid X
     * @param {number} gridY - Target grid Y
     */
    handleMouseClick(playerId, gridX, gridY) {
        const playerState = this.playerManager.getPlayer(playerId);
        if (!playerState) {
            return;
        }
        
        const character = this._getPlayerCharacter(playerId);
        if (!character) {
            return;
        }
        
        // Check if target grid has another character (for attack)
        const targetEntityId = this.world.getEntityAtGrid(gridX, gridY);
        
        if (targetEntityId && targetEntityId !== character.id) {
            // Target grid has another character
            const targetEntity = this.world.entities.get(targetEntityId);
            if (targetEntity) {
                // Check if character is close enough (|dx|, |dy| <= 1)
                const dx = Math.abs(character.gridX - gridX);
                const dy = Math.abs(character.gridY - gridY);
                
                if (dx <= 1 && dy <= 1) {
                    // Close enough to attack
                    // Determine if character is peaceful (for now, assume all are peaceful)
                    const isPeaceful = true; // TODO: Get from character data
                    
                    if (isPeaceful) {
                        character.pose = 4; // Peaceful attack pose
                    } else {
                        character.pose = 104; // Combat attack pose
                    }
                    
                    // Stop movement for attack
                    character.speed = 0;
                    character.hasTarget = false;
                    character.targetGridX = undefined;
                    character.targetGridY = undefined;
                    
                    // Mark for update
                    character.updatedFields = character.updatedFields || [];
                    if (!character.updatedFields.includes('p')) {
                        character.updatedFields.push('p');
                    }
                    if (!character.updatedFields.includes('s')) {
                        character.updatedFields.push('s');
                    }
                    
                    // Trigger world update immediately (from operation)
                    this.world.emit('charactersHavingDeltas', [{
                        character: character,
                        updatedFields: character.updatedFields
                    }], true); // true = immediate
                    return;
                }
            }
        }
        
        // No character at target, or too far - move to target
        // Use world.moveCharacter to set target, similar to GameWorld
        this.world.moveCharacter(character.id, gridX, gridY);
        
        // Set walking pose and speed (GameWorld._updateMovement will handle direction and movement)
        character.speed = 1; // Walking speed
        character.pose = 2; // Walking pose (peaceful walking)
        
        // Mark for update
        character.updatedFields = character.updatedFields || [];
        if (!character.updatedFields.includes('s')) {
            character.updatedFields.push('s');
        }
        if (!character.updatedFields.includes('p')) {
            character.updatedFields.push('p');
        }
        
        // Trigger world update immediately (from operation)
        this.world.emit('charactersHavingDeltas', [{
            character: character,
            updatedFields: character.updatedFields
        }], true); // true = immediate
    }
    
    /**
     * Get player's character from world entities
     * @param {string} playerId - Player ID
     * @returns {Object|null} Character entity or null
     */
    _getPlayerCharacter(playerId) {
        // Find character owned by this player
        for (const entity of this.world.entities.values()) {
            if (entity.playerId === playerId) {
                return entity;
            }
        }
        return null;
    }
}

module.exports = OperationHandler;

