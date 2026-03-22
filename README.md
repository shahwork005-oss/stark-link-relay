# Stark-Link Relay Server

A simple WebSocket relay server for Stark-Link cross-device communication.

## Quick Deploy to Render (Free)

### Option 1: One-Click Deploy

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy)

1. Click the button above
2. Connect your GitHub repository
3. Render will auto-detect Node.js and deploy

### Option 2: Manual Deploy via CLI

```bash
# Install Render CLI
brew install render-cli  # macOS
# or download from https://render.com/docs/cli

# Login
render login

# Deploy (creates a new web service)
render deploy --serviceType=web --plan=free
```

### Option 3: Deploy via GitHub (Recommended)

1. Push this folder to a GitHub repository
2. Go to https://render.com
3. Click "New" → "Web Service"
4. Connect your GitHub repo
5. Render auto-deploys on every push

## Configuration

Environment variables:
- `PORT` - defaults to 8080 (Render sets this automatically)
- `NODE_ENV` - set to "production"

## API

### WebSocket Messages

**Client → Server:**

```javascript
// Register as a new device
{ "type": "register", "deviceId": "uuid", "deviceName": "My Laptop" }

// Create a new room
{ "type": "create" }

// Join an existing room
{ "type": "join", "roomCode": "ABC123" }

// Send data to specific peer
{ "type": "data", "targetId": "peer-uuid", "data": "...", "dataType": "clipboard" }

// Broadcast to all in room
{ "type": "broadcast", "data": "..." }

// WebRTC signaling
{ "type": "signal", "targetId": "peer-uuid", "signal": "..." }
```

**Server → Client:**

```javascript
// Room created
{ "type": "room_created", "roomCode": "ABC123" }

// Peer joined
{ "type": "peer_joined", "deviceId": "uuid", "deviceName": "Other Device" }

// Peer left
{ "type": "peer_left", "deviceId": "uuid" }

// Received data
{ "type": "data", "fromId": "uuid", "fromName": "Device", "data": "...", "dataType": "clipboard" }

// Received broadcast
{ "type": "broadcast", "fromId": "uuid", "fromName": "Device", "data": "..." }

// WebRTC signal received
{ "type": "signal", "fromId": "uuid", "fromName": "Device", "signal": "..." }
```

## Usage

1. Deploy this server to Render (free tier)
2. Note your relay URL: `https://your-service.onrender.com`
3. Configure your Stark-Link clients to use this relay URL
4. Share room codes between devices to connect

## Free Tier Limits

- 750 hours/month (enough for ~1 device 24/7)
- Sleeps after 15 minutes of inactivity (cold starts ~30s)
- 512MB RAM

For always-on relay, upgrade to paid plan or use Railway/Render paid tier.
