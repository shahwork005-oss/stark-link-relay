const http = require('http');
const WebSocket = require('ws');

const PORT = process.env.PORT || 8080;

const server = http.createServer((req, res) => {
    if (req.url === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok', rooms: rooms.size, clients: wss.clients.size }));
    } else {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end('Stark-Link Relay Server');
    }
});

const wss = new WebSocket.Server({ server });

const rooms = new Map();
const clients = new Map();

function generateRoomCode() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

function broadcastToRoom(roomCode, excludeWs, message) {
    const room = rooms.get(roomCode);
    if (!room) return;
    
    room.forEach(client => {
        if (client !== excludeWs && client.readyState === WebSocket.OPEN) {
            client.send(message);
        }
    });
}

function handleMessage(ws, data) {
    try {
        const msg = JSON.parse(data.toString());
        
        switch (msg.type) {
            case 'register':
                ws.deviceId = msg.deviceId;
                ws.deviceName = msg.deviceName || 'Unknown';
                console.log(`Device registered: ${ws.deviceId} (${ws.deviceName})`);
                
                const roomCode = generateRoomCode();
                rooms.set(roomCode, new Set([ws]));
                ws.roomCode = roomCode;
                
                ws.send(JSON.stringify({
                    type: 'room_created',
                    roomCode: roomCode
                }));
                break;
                
            case 'join':
                ws.deviceId = msg.deviceId;
                ws.deviceName = msg.deviceName || 'Unknown';
                ws.roomCode = msg.roomCode;
                
                if (!rooms.has(ws.roomCode)) {
                    rooms.set(ws.roomCode, new Set());
                }
                rooms.get(ws.roomCode).add(ws);
                
                console.log(`Device ${ws.deviceId} joined room ${ws.roomCode}`);
                
                broadcastToRoom(ws.roomCode, ws, JSON.stringify({
                    type: 'peer_joined',
                    deviceId: ws.deviceId,
                    deviceName: ws.deviceName
                }));
                break;
                
            case 'leave':
                if (ws.roomCode && rooms.has(ws.roomCode)) {
                    rooms.get(ws.roomCode).delete(ws);
                    broadcastToRoom(ws.roomCode, ws, JSON.stringify({
                        type: 'peer_left',
                        deviceId: ws.deviceId
                    }));
                }
                break;
                
            case 'signal':
                if (msg.targetId && ws.roomCode) {
                    const room = rooms.get(ws.roomCode);
                    if (room) {
                        room.forEach(client => {
                            if (client.deviceId === msg.targetId && client.readyState === WebSocket.OPEN) {
                                client.send(JSON.stringify({
                                    type: 'signal',
                                    fromId: ws.deviceId,
                                    fromName: ws.deviceName,
                                    signal: msg.signal
                                }));
                            }
                        });
                    }
                }
                break;
                
            case 'data':
                if (msg.targetId && ws.roomCode) {
                    broadcastToRoom(ws.roomCode, ws, JSON.stringify({
                        type: 'data',
                        fromId: ws.deviceId,
                        fromName: ws.deviceName,
                        data: msg.data,
                        dataType: msg.dataType
                    }));
                }
                break;
                
            case 'broadcast':
                if (ws.roomCode) {
                    broadcastToRoom(ws.roomCode, ws, JSON.stringify({
                        type: 'broadcast',
                        fromId: ws.deviceId,
                        fromName: ws.deviceName,
                        data: msg.data
                    }));
                }
                break;
                
            default:
                console.log('Unknown message type:', msg.type);
        }
    } catch (err) {
        console.error('Error handling message:', err);
    }
}

wss.on('connection', (ws, req) => {
    const ip = req.socket.remoteAddress;
    console.log(`New connection from ${ip}`);
    
    ws.on('message', (data) => handleMessage(ws, data));
    
    ws.on('close', () => {
        console.log(`Connection closed: ${ws.deviceId || 'unknown'}`);
        
        if (ws.roomCode && rooms.has(ws.roomCode)) {
            const room = rooms.get(ws.roomCode);
            room.delete(ws);
            
            broadcastToRoom(ws.roomCode, null, JSON.stringify({
                type: 'peer_left',
                deviceId: ws.deviceId
            }));
            
            if (room.size === 0) {
                rooms.delete(ws.roomCode);
                console.log(`Room ${ws.roomCode} deleted (empty)`);
            }
        }
    });
    
    ws.on('error', (err) => {
        console.error('WebSocket error:', err.message);
    });
});

server.listen(PORT, () => {
    console.log(`Stark-Link Relay Server running on port ${PORT}`);
});
console.log(`Rooms: ${rooms.size}, Connected clients: ${wss.clients.size}`);

setInterval(() => {
    console.log(`[Status] Rooms: ${rooms.size}, Connected clients: ${wss.clients.size}`);
}, 60000);
