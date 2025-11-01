/**
 * XSocket - Network Socket Layer for Helbreath Web Client
 * Ported from XSocket.cpp
 * This provides a higher-level interface while mocking actual TCP/UDP implementation
 */

class XSocket {
    constructor(type = XSocket.TYPE_NORMAL) {
        this.type = type;
        this.isConnected = false;
        this.isAvailable = true;
        this.address = '';
        this.port = 0;
        
        // Buffers
        this.receiveBuffer = [];
        this.sendBuffer = [];
        this.unsentData = [];
        
        // Message queue
        this.messageQueue = [];
        
        // Statistics
        this.stats = {
            bytesSent: 0,
            bytesReceived: 0,
            messagesSent: 0,
            messagesReceived: 0
        };
        
        // Event handlers
        this.onConnect = null;
        this.onDisconnect = null;
        this.onMessage = null;
        this.onError = null;
        
        // Mock WebSocket for future real implementation
        this.mockWebSocket = null;
    }
    
    /**
     * Connect to server (mocked)
     * @param {string} address 
     * @param {number} port 
     */
    connect(address, port) {
        HBUtils.log(`XSocket: Connecting to ${address}:${port} (MOCKED)`);
        
        this.address = address;
        this.port = port;
        
        // Simulate connection delay
        setTimeout(() => {
            this.isConnected = true;
            HBUtils.log(`XSocket: Connected to ${address}:${port} (MOCKED)`);
            
            if (this.onConnect) {
                this.onConnect();
            }
        }, 100);
        
        return true;
    }
    
    /**
     * Disconnect from server
     */
    disconnect() {
        if (!this.isConnected) return;
        
        HBUtils.log(`XSocket: Disconnecting from ${this.address}:${this.port}`);
        
        this.isConnected = false;
        this.receiveBuffer = [];
        this.sendBuffer = [];
        this.messageQueue = [];
        
        if (this.onDisconnect) {
            this.onDisconnect();
        }
    }
    
    /**
     * Send a message (mocked)
     * @param {Object} message 
     */
    sendMessage(message) {
        if (!this.isConnected) {
            HBUtils.log('XSocket: Cannot send message - not connected', 'warn');
            return false;
        }
        
        // In real implementation, this would serialize and send via WebSocket
        // For now, we just log it
        const data = JSON.stringify(message);
        HBUtils.log(`XSocket: Sending message (${data.length} bytes) (MOCKED)`);
        
        this.sendBuffer.push(message);
        this.stats.bytesSent += data.length;
        this.stats.messagesSent++;
        
        // Mock: Simulate receiving acknowledgment
        if (message.requiresAck) {
            setTimeout(() => {
                this.receiveMessage({
                    type: 'ACK',
                    messageId: message.id
                });
            }, 50);
        }
        
        return true;
    }
    
    /**
     * Receive a message (mocked - normally called by WebSocket)
     * @param {Object} message 
     */
    receiveMessage(message) {
        HBUtils.log(`XSocket: Received message: ${message.type} (MOCKED)`);
        
        this.messageQueue.push(message);
        this.stats.messagesReceived++;
        
        if (this.onMessage) {
            this.onMessage(message);
        }
    }
    
    /**
     * Get next message from queue
     */
    getNextMessage() {
        return this.messageQueue.shift();
    }
    
    /**
     * Check if messages are available
     */
    hasMessages() {
        return this.messageQueue.length > 0;
    }
    
    /**
     * Process all queued messages
     * @param {Function} handler 
     */
    processMessages(handler) {
        while (this.hasMessages()) {
            const message = this.getNextMessage();
            handler(message);
        }
    }
    
    /**
     * Get connection statistics
     */
    getStats() {
        return { ...this.stats };
    }
    
    /**
     * Clear all buffers
     */
    clearBuffers() {
        this.receiveBuffer = [];
        this.sendBuffer = [];
        this.messageQueue = [];
        this.unsentData = [];
    }
    
    /**
     * Simulate receiving data (for testing)
     * @param {string} type 
     * @param {Object} data 
     */
    simulateReceive(type, data) {
        this.receiveMessage({ type, data, timestamp: Date.now() });
    }
}

// Socket types
XSocket.TYPE_NORMAL = 1;
XSocket.TYPE_LISTEN = 2;
XSocket.TYPE_SHUTDOWN = 3;

// Socket events
XSocket.EVENT = {
    CONNECT: 'connect',
    DISCONNECT: 'disconnect',
    MESSAGE: 'message',
    ERROR: 'error'
};

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = XSocket;
}

