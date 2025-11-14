class EventQueue {
    constructor() {
        this.queue = [];
    }

    push(deltas) {
        if (!Array.isArray(deltas) || deltas.length === 0) return;
        this.queue.push(...deltas);
    }

    drain() {
        if (this.queue.length === 0) return [];
        const items = this.queue.slice();
        this.queue.length = 0;
        return items;
    }
}

class EventHandler {
    constructor(url) {
        this.url = url;
        this.socket = null;
        this.queue = new EventQueue();
        this.onHello = null;
        this.onReconnect = null; // 重连成功回调
        this.isConnected = false;
        this.reconnectAttempts = 0;
        this._connect();
    }

    _connect() {
        const socket = new WebSocket(this.url);
        this.socket = socket;

        socket.addEventListener('open', () => {
            const wasReconnecting = !this.isConnected && this.reconnectAttempts > 0;
            this.isConnected = true;
            this.reconnectAttempts = 0;
            console.info('[EventHandler] Connected to mock server:', this.url);
            
            // 连接成功后立即发送心跳，确保服务器知道客户端在线
            // 不等待 onHello，因为心跳是独立的
            this.sendPlayerHeartbeat();
            
            // 如果是重连，触发恢复回调
            if (wasReconnecting && this.onReconnect && typeof this.onReconnect === 'function') {
                this.onReconnect();
            }
        });

        socket.addEventListener('message', (event) => {
            let packet = null;
            try {
                packet = JSON.parse(event.data);
            } catch (err) {
                console.error('[EventHandler] Failed to parse packet:', err);
                return;
            }

            if (!packet || typeof packet.type !== 'string') return;
            switch (packet.type) {
                case 'hello':
                    if (this.onHello && typeof this.onHello === 'function') {
                        this.onHello(packet.payload || {});
                    }
                    break;
                case 'delta':
                    this.queue.push(packet.payload);
                    break;
                default:
                    break;
            }
        });

        socket.addEventListener('close', () => {
            this.isConnected = false;
            this.reconnectAttempts++;
            console.warn(`[EventHandler] Disconnected. Retrying in 2 seconds... (attempt ${this.reconnectAttempts})`);
            this.socket = null;
            setTimeout(() => this._connect(), 2000);
        });

        socket.addEventListener('error', (err) => {
            console.error('[EventHandler] Socket error:', err);
        });
    }

    /// Command helpers
    sendCommand(command, payload = {}) {
        if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return;
        const packet = { type: 'command', command, payload };
        this.socket.send(JSON.stringify(packet));
    }

    /// Send player status update
    sendPlayerStatus(status) {
        if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return;
        const packet = { type: 'playerStatus', status };
        this.socket.send(JSON.stringify(packet));
    }

    /// Send player heartbeat
    sendPlayerHeartbeat() {
        if (!this.socket || this.socket.readyState !== WebSocket.OPEN) {
            console.warn('[EventHandler] Cannot send heartbeat: socket not open');
            return;
        }
        const packet = { type: 'playerHeartbeat' };
        this.socket.send(JSON.stringify(packet));
        console.debug('[EventHandler] Heartbeat sent');
    }

    /// Send player operation (instant)
    sendPlayerOperation(operation) {
        if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return;
        const packet = { type: 'playerOperation', operation };
        this.socket.send(JSON.stringify(packet));
    }

    /// Send sync state (for validation)
    /// @param {Array} characters - Array of character objects with {id, x, y}
    sendSyncState(characters) {
        if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return;
        const packet = { type: 'syncState', characters };
        this.socket.send(JSON.stringify(packet));
    }

    drain() {
        return this.queue.drain();
    }

    /**
     * 检查连接状态
     * @returns {boolean} 是否已连接
     */
    isSocketConnected() {
        return this.isConnected && this.socket && this.socket.readyState === WebSocket.OPEN;
    }

    /**
     * 恢复网络连接（重新发送心跳和状态）
     * 在连接恢复后调用，用于重新同步客户端状态
     */
    recoverConnection() {
        if (!this.isSocketConnected()) {
            console.warn('[EventHandler] Cannot recover: socket not connected');
            return;
        }

        console.info('[EventHandler] Recovering connection...');
        
        // 立即发送心跳
        this.sendPlayerHeartbeat();
        
        // 注意：状态更新会在游戏循环中自动发送，这里不需要手动发送
        // 如果需要立即同步状态，可以在这里调用 sendPlayerStatus
    }
}

if (typeof window !== 'undefined') {
    window.EventHandler = EventHandler;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = EventHandler;
}

