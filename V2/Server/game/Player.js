/**
 * Player class for game server
 * Represents a logged-in player with camera and characters
 */
class Player {
    constructor(playerId, playerData) {
        this.playerId = playerId;
        this.playerData = playerData; // From database
        
        // Camera object
        this.camera = {
            x: 0,
            y: 0,
            zoom: 1.0
        };
        
        // Characters list (active characters owned by this player)
        this.characters = new Map(); // characterId -> Character instance
        
        // Current selected character (the one being played)
        this.currentCharacterId = null;
        
        // Connection info
        this.websocket = null;
        this.connected = false;
        
        // Timestamps
        this.createdAt = Date.now();
        this.lastUpdate = Date.now();
    }
    
    /**
     * Set WebSocket connection
     * @param {WebSocket} ws - WebSocket connection
     */
    setWebSocket(ws) {
        this.websocket = ws;
        this.connected = ws && ws.readyState === 1;
    }
    
    /**
     * Add a character to this player
     * @param {Character} character - Character instance
     */
    addCharacter(character) {
        this.characters.set(character.characterId, character);
        character.setOwner(this);
    }
    
    /**
     * Remove a character
     * @param {number} characterId - Character ID
     */
    removeCharacter(characterId) {
        const character = this.characters.get(characterId);
        if (character) {
            character.setOwner(null);
            this.characters.delete(characterId);
        }
    }
    
    /**
     * Get current character
     * @returns {Character|null}
     */
    getCurrentCharacter() {
        if (!this.currentCharacterId) return null;
        return this.characters.get(this.currentCharacterId) || null;
    }
    
    /**
     * Set current character
     * @param {number} characterId - Character ID
     */
    setCurrentCharacter(characterId) {
        if (this.characters.has(characterId)) {
            this.currentCharacterId = characterId;
            const character = this.getCurrentCharacter();
            if (character) {
                // Bind camera to character position
                this.camera.x = character.gridX * 32; // Convert grid to pixels
                this.camera.y = character.gridY * 32;
            }
        }
    }
    
    /**
     * Update camera position
     * @param {number} x - X position in pixels
     * @param {number} y - Y position in pixels
     */
    updateCamera(x, y) {
        this.camera.x = x;
        this.camera.y = y;
        this.lastUpdate = Date.now();
    }
    
    /**
     * Send message to client
     * @param {Object} message - Message object
     */
    send(message) {
        if (this.websocket && this.connected && this.websocket.readyState === 1) {
            try {
                this.websocket.send(JSON.stringify(message));
            } catch (error) {
                console.error(`[Player] Error sending message to player ${this.playerId}:`, error);
                this.connected = false;
            }
        }
    }
    
    /**
     * Check if player is connected
     * @returns {boolean}
     */
    isConnected() {
        return this.connected && this.websocket && this.websocket.readyState === 1;
    }
}

module.exports = Player;



