/**
 * PlayerConnections - Manages player connection mappings
 * Maps player IDs to connection objects (IP, port, socket, etc.)
 */
class PlayerConnections {
    constructor() {
        // Map of player ID to connection object
        this.connections = new Map();
    }

    /**
     * Create a new player connection
     * @param {string|number} playerId - Unique player identifier
     * @param {Object} connection - Connection object
     * @param {Object} connection.socket - WebSocket connection
     * @param {string} [connection.ip] - Client IP address
     * @param {number} [connection.port] - Client port
     * @param {Object} [connection.metadata] - Additional connection metadata
     */
    createConnection(playerId, connection) {
        const connectionData = {
            playerId,
            socket: connection.socket,
            ip: connection.ip || this._extractIP(connection.socket),
            port: connection.port || this._extractPort(connection.socket),
            connectedAt: Date.now(),
            lastHeartbeat: Date.now(),
            metadata: connection.metadata || {}
        };
        this.connections.set(playerId, connectionData);
        return connectionData;
    }

    /**
     * Read/get a player connection
     * @param {string|number} playerId - Player ID
     * @returns {Object|null} Connection object or null if not found
     */
    getConnection(playerId) {
        return this.connections.get(playerId) || null;
    }

    /**
     * Update a player connection
     * @param {string|number} playerId - Player ID
     * @param {Object} updates - Updates to apply
     */
    updateConnection(playerId, updates) {
        const connection = this.connections.get(playerId);
        if (connection) {
            Object.assign(connection, updates);
            if (updates.heartbeat) {
                connection.lastHeartbeat = Date.now();
            }
        }
    }

    /**
     * Update connection heartbeat
     * @param {string|number} playerId - Player ID
     */
    updateHeartbeat(playerId) {
        const connection = this.connections.get(playerId);
        if (connection) {
            connection.lastHeartbeat = Date.now();
        }
    }

    /**
     * Delete/remove a player connection
     * @param {string|number} playerId - Player ID
     * @returns {boolean} True if connection was removed, false if not found
     */
    deleteConnection(playerId) {
        return this.connections.delete(playerId);
    }

    /**
     * Check if a connection exists
     * @param {string|number} playerId - Player ID
     * @returns {boolean} True if connection exists
     */
    hasConnection(playerId) {
        return this.connections.has(playerId);
    }

    /**
     * Get all connections
     * @returns {Map} Map of all connections
     */
    getAllConnections() {
        return this.connections;
    }

    /**
     * Get all player IDs with active connections
     * @returns {Array} Array of player IDs
     */
    getAllPlayerIds() {
        return Array.from(this.connections.keys());
    }

    /**
     * Get connection by socket
     * @param {Object} socket - WebSocket object
     * @returns {Object|null} Connection object or null if not found
     */
    getConnectionBySocket(socket) {
        for (const connection of this.connections.values()) {
            if (connection.socket === socket) {
                return connection;
            }
        }
        return null;
    }

    /**
     * Get player ID by socket
     * @param {Object} socket - WebSocket object
     * @returns {string|number|null} Player ID or null if not found
     */
    getPlayerIdBySocket(socket) {
        const connection = this.getConnectionBySocket(socket);
        return connection ? connection.playerId : null;
    }

    /**
     * Clean up stale connections (connections that haven't heartbeated in a while)
     * @param {number} maxAge - Maximum age in milliseconds (default: 1 minute)
     * @returns {Array} Array of removed player IDs
     */
    cleanupStaleConnections(maxAge = 60 * 1000) {
        const now = Date.now();
        const removed = [];
        for (const [playerId, connection] of this.connections.entries()) {
            // Check if socket is still open
            if (connection.socket && connection.socket.readyState !== 1) {
                // WebSocket.OPEN = 1
                this.connections.delete(playerId);
                removed.push(playerId);
                continue;
            }
            // Check heartbeat timeout
            if (connection.lastHeartbeat && (now - connection.lastHeartbeat) > maxAge) {
                this.connections.delete(playerId);
                removed.push(playerId);
            }
        }
        return removed;
    }

    /**
     * Extract IP address from socket
     * @private
     * @param {Object} socket - WebSocket or request object
     * @returns {string} IP address
     */
    _extractIP(socket) {
        if (socket._socket && socket._socket.remoteAddress) {
            return socket._socket.remoteAddress;
        }
        if (socket.upgradeReq && socket.upgradeReq.socket && socket.upgradeReq.socket.remoteAddress) {
            return socket.upgradeReq.socket.remoteAddress;
        }
        if (socket.remoteAddress) {
            return socket.remoteAddress;
        }
        return 'unknown';
    }

    /**
     * Extract port from socket
     * @private
     * @param {Object} socket - WebSocket or request object
     * @returns {number} Port number
     */
    _extractPort(socket) {
        if (socket._socket && socket._socket.remotePort) {
            return socket._socket.remotePort;
        }
        if (socket.upgradeReq && socket.upgradeReq.socket && socket.upgradeReq.socket.remotePort) {
            return socket.upgradeReq.socket.remotePort;
        }
        if (socket.remotePort) {
            return socket.remotePort;
        }
        return 0;
    }

    /**
     * Send message to a specific player
     * @param {string|number} playerId - Player ID
     * @param {Object} message - Message to send
     * @returns {boolean} True if message was sent, false if connection not found or closed
     */
    sendToPlayer(playerId, message) {
        const connection = this.connections.get(playerId);
        if (!connection || !connection.socket) {
            return false;
        }
        if (connection.socket.readyState === 1) { // WebSocket.OPEN
            try {
                connection.socket.send(JSON.stringify(message));
                return true;
            } catch (error) {
                console.error(`[PlayerConnections] Error sending message to player ${playerId}:`, error);
                return false;
            }
        }
        return false;
    }

    /**
     * Broadcast message to all connected players
     * @param {Object} message - Message to broadcast
     * @param {Array} [excludePlayerIds] - Array of player IDs to exclude from broadcast
     */
    broadcast(message, excludePlayerIds = []) {
        const data = JSON.stringify(message);
        const excludeSet = new Set(excludePlayerIds);
        for (const [playerId, connection] of this.connections.entries()) {
            if (excludeSet.has(playerId)) {
                continue;
            }
            if (connection.socket && connection.socket.readyState === 1) {
                try {
                    connection.socket.send(data);
                } catch (error) {
                    console.error(`[PlayerConnections] Error broadcasting to player ${playerId}:`, error);
                }
            }
        }
    }
}

module.exports = PlayerConnections;

