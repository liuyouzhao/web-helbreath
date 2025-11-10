const http = require('http');
const WebSocket = require('ws');
const MockWorld = require('./MockWorld');

const PORT = 8088;

const world = new MockWorld({
    gridSize: 32,
    gridNumX: 512,
    gridNumY: 512,
    behaviorInterval: 900
});

const server = http.createServer();
const wss = new WebSocket.Server({ server });

const clients = new Set();

function broadcast(message) {
    const data = JSON.stringify(message);
    for (const ws of clients) {
        if (ws.readyState === WebSocket.OPEN) {
            ws.send(data);
        }
    }
}

wss.on('connection', (ws) => {
    clients.add(ws);

    ws.on('close', () => {
        clients.delete(ws);
    });

    ws.on('message', (msg) => {
        let packet = null;
        try {
            packet = JSON.parse(msg);
        } catch (err) {
            console.warn('[MockServer] Received non-JSON message', err);
            return;
        }

        if (!packet || packet.type !== 'command') {
            return;
        }

        const { command, payload = {} } = packet;
        switch (command) {
            case 'spawn': {
                const count = Math.max(1, Math.min(2000, Number(payload.count) || 0));
                const centerGX = typeof payload.centerGX === 'number' ? payload.centerGX : undefined;
                const centerGY = typeof payload.centerGY === 'number' ? payload.centerGY : undefined;
                const radiusX = typeof payload.radiusX === 'number' ? payload.radiusX : undefined;
                const radiusY = typeof payload.radiusY === 'number' ? payload.radiusY : undefined;
                world.spawn(count, centerGX, centerGY, radiusX, radiusY);
                break;
            }
            case 'start':
                world.start();
                break;
            case 'stop':
                world.stop();
                break;
            case 'clear':
                world.clear();
                break;
            default:
                break;
        }
    });

    ws.send(JSON.stringify({
        type: 'hello',
        payload: {
            gridSize: world.gridSize,
            gridNumX: world.gridNumX,
            gridNumY: world.gridNumY
        }
    }));

    const snapshot = world.getSnapshot();
    if (snapshot.length) {
        ws.send(JSON.stringify({
            type: 'delta',
            payload: snapshot
        }));
    }
});

world.on('delta', (deltas) => {
    if (!deltas || deltas.length === 0) return;
    broadcast({
        type: 'delta',
        payload: deltas
    });
});

server.listen(PORT, () => {
    console.log(`[MockServer] WebSocket server listening on ws://localhost:${PORT}`);
});

