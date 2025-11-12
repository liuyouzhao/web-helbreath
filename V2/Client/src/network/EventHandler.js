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
        this._connect();
    }

    _connect() {
        const socket = new WebSocket(this.url);
        this.socket = socket;

        socket.addEventListener('open', () => {
            console.info('[EventHandler] Connected to mock server:', this.url);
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
            console.warn('[EventHandler] Disconnected. Retrying in 2 seconds...');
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
        if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return;
        const packet = { type: 'playerHeartbeat' };
        this.socket.send(JSON.stringify(packet));
    }

    /// Send player operation (instant)
    sendPlayerOperation(operation) {
        if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return;
        const packet = { type: 'playerOperation', operation };
        this.socket.send(JSON.stringify(packet));
    }

    drain() {
        return this.queue.drain();
    }
}

if (typeof window !== 'undefined') {
    window.EventHandler = EventHandler;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = EventHandler;
}

