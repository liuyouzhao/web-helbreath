/**
 * Message Handler for Helbreath Web Client
 * Ported from Msg.cpp and NetMessages.h
 */

class MessageHandler {
    constructor(game) {
        this.game = game;
        this.handlers = new Map();
        
        // Register message handlers
        this.registerHandlers();
    }
    
    /**
     * Register all message type handlers
     */
    registerHandlers() {
        this.handlers.set(MessageType.INIT_PLAYER, this.handleInitPlayer.bind(this));
        this.handlers.set(MessageType.INIT_DATA, this.handleInitData.bind(this));
        this.handlers.set(MessageType.MOTION, this.handleMotion.bind(this));
        this.handlers.set(MessageType.CHAT, this.handleChat.bind(this));
        this.handlers.set(MessageType.ITEM, this.handleItem.bind(this));
        this.handlers.set(MessageType.NOTIFY, this.handleNotify.bind(this));
        this.handlers.set(MessageType.MAP_DATA, this.handleMapData.bind(this));
        this.handlers.set(MessageType.LOGIN_RESPONSE, this.handleLoginResponse.bind(this));
        this.handlers.set(MessageType.LOGOUT, this.handleLogout.bind(this));
        this.handlers.set(MessageType.PING, this.handlePing.bind(this));
        this.handlers.set(MessageType.PONG, this.handlePong.bind(this));
    }
    
    /**
     * Handle incoming message
     * @param {Object} message 
     */
    handleMessage(message) {
        const handler = this.handlers.get(message.type);
        
        if (handler) {
            try {
                handler(message.data);
            } catch (error) {
                HBUtils.log(`Error handling message type ${message.type}: ${error.message}`, 'error');
            }
        } else {
            HBUtils.log(`Unknown message type: ${message.type}`, 'warn');
        }
    }
    
    /**
     * Handle player initialization
     */
    handleInitPlayer(data) {
        HBUtils.log('Handling InitPlayer message');
        // Initialize player character
        if (this.game.onInitPlayer) {
            this.game.onInitPlayer(data);
        }
    }
    
    /**
     * Handle initial game data
     */
    handleInitData(data) {
        HBUtils.log('Handling InitData message');
        // Load initial game state
        if (this.game.onInitData) {
            this.game.onInitData(data);
        }
    }
    
    /**
     * Handle motion/movement updates
     */
    handleMotion(data) {
        // Update entity positions
        if (this.game.onMotion) {
            this.game.onMotion(data);
        }
    }
    
    /**
     * Handle chat messages
     */
    handleChat(data) {
        HBUtils.log(`Chat: ${data.sender}: ${data.message}`);
        if (this.game.onChat) {
            this.game.onChat(data);
        }
    }
    
    /**
     * Handle item updates
     */
    handleItem(data) {
        if (this.game.onItem) {
            this.game.onItem(data);
        }
    }
    
    /**
     * Handle notifications
     */
    handleNotify(data) {
        HBUtils.log(`Notification: ${data.message}`);
        if (this.game.onNotify) {
            this.game.onNotify(data);
        }
    }
    
    /**
     * Handle map data
     */
    handleMapData(data) {
        HBUtils.log('Handling MapData message');
        if (this.game.onMapData) {
            this.game.onMapData(data);
        }
    }
    
    /**
     * Handle login response
     */
    handleLoginResponse(data) {
        HBUtils.log(`Login response: ${data.success ? 'Success' : 'Failed'}`);
        if (this.game.onLoginResponse) {
            this.game.onLoginResponse(data);
        }
    }
    
    /**
     * Handle logout
     */
    handleLogout(data) {
        HBUtils.log('Handling Logout message');
        if (this.game.onLogout) {
            this.game.onLogout(data);
        }
    }
    
    /**
     * Handle ping
     */
    handlePing(data) {
        // Respond with pong
        if (this.game.socket) {
            this.game.socket.sendMessage({ type: MessageType.PONG });
        }
    }
    
    /**
     * Handle pong
     */
    handlePong(data) {
        // Update latency
        if (this.game.onPong) {
            this.game.onPong(data);
        }
    }
}

/**
 * Message Types (from NetMessages.h)
 */
const MessageType = {
    // Connection
    LOGIN: 'LOGIN',
    LOGIN_RESPONSE: 'LOGIN_RESPONSE',
    LOGOUT: 'LOGOUT',
    
    // Initialization
    INIT_PLAYER: 'INIT_PLAYER',
    INIT_DATA: 'INIT_DATA',
    
    // Game state
    MOTION: 'MOTION',
    CHAT: 'CHAT',
    ITEM: 'ITEM',
    NOTIFY: 'NOTIFY',
    MAP_DATA: 'MAP_DATA',
    
    // Network
    PING: 'PING',
    PONG: 'PONG',
    ACK: 'ACK',
    
    // Player actions
    MOVE: 'MOVE',
    ATTACK: 'ATTACK',
    USE_ITEM: 'USE_ITEM',
    CAST_MAGIC: 'CAST_MAGIC',
    USE_SKILL: 'USE_SKILL',
    
    // System
    ERROR: 'ERROR'
};

/**
 * Message Builder - Helper to create messages
 */
class MessageBuilder {
    static login(username, password) {
        return {
            type: MessageType.LOGIN,
            data: { username, password },
            timestamp: Date.now()
        };
    }
    
    static move(x, y, direction) {
        return {
            type: MessageType.MOVE,
            data: { x, y, direction },
            timestamp: Date.now()
        };
    }
    
    static attack(targetId) {
        return {
            type: MessageType.ATTACK,
            data: { targetId },
            timestamp: Date.now()
        };
    }
    
    static chat(message, channel = 'general') {
        return {
            type: MessageType.CHAT,
            data: { message, channel },
            timestamp: Date.now()
        };
    }
    
    static useItem(itemId, slot) {
        return {
            type: MessageType.USE_ITEM,
            data: { itemId, slot },
            timestamp: Date.now()
        };
    }
    
    static castMagic(magicId, targetX, targetY, targetId = null) {
        return {
            type: MessageType.CAST_MAGIC,
            data: { magicId, targetX, targetY, targetId },
            timestamp: Date.now()
        };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { MessageHandler, MessageType, MessageBuilder };
}

