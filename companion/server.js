const http = require('http');
const crypto = require('crypto');
const DiscordIPC = require('./discord-ipc');

const PORT = parseInt(process.env.RPC_PORT, 10) || 3020;
const isNativeMode = process.argv.includes('--native-messaging');

const discord = new DiscordIPC();

console.log('====================================================');
console.log('       DISCORD RICH PRESENCE - COMPANION BRIDGE     ');
console.log('====================================================');

let reconnectTimeout = null;

function scheduleDiscordReconnect() {
  if (reconnectTimeout) return;
  reconnectTimeout = setTimeout(() => {
    reconnectTimeout = null;
    initDiscord();
  }, 5000);
}

// Connect to Discord client IPC
async function initDiscord() {
  try {
    console.log('[Discord] Connecting to Discord desktop client...');
    await discord.connect();
  } catch (err) {
    console.warn('[Discord] Discord Desktop not detected yet. Retrying in 5s...');
    scheduleDiscordReconnect();
  }
}

discord.on('ready', (user) => {
  console.log(`[Discord] Ready! User: ${user && user.user ? user.user.username : 'Desktop User'}`);
});

discord.on('disconnected', () => {
  console.warn('[Discord] IPC connection closed. Reconnecting in 5s...');
  scheduleDiscordReconnect();
});

initDiscord();

// ============================================================================
// MODE 1: NATIVE MESSAGING HOST (Chrome & Firefox stdin/stdout)
// ============================================================================
if (isNativeMode) {
  console.log('[Mode] Running in Native Messaging Host mode');

  function sendNativeMessage(msg) {
    try {
      const jsonBuf = Buffer.from(JSON.stringify(msg), 'utf8');
      const header = Buffer.alloc(4);
      header.writeUInt32LE(jsonBuf.length, 0);
      process.stdout.write(Buffer.concat([header, jsonBuf]));
    } catch (e) {
      console.error('[Native] Error sending native message:', e.message);
    }
  }

  let inputBuffer = Buffer.alloc(0);

  process.stdin.on('data', async (chunk) => {
    inputBuffer = Buffer.concat([inputBuffer, chunk]);

    while (inputBuffer.length >= 4) {
      const msgLen = inputBuffer.readUInt32LE(0);
      if (inputBuffer.length < 4 + msgLen) {
        break; // Wait for full frame
      }

      const msgData = inputBuffer.subarray(4, 4 + msgLen);
      inputBuffer = inputBuffer.subarray(4 + msgLen);

      try {
        const payload = JSON.parse(msgData.toString('utf8'));
        await handleExtensionMessage(payload);
        sendNativeMessage({ status: 'OK' });
      } catch (err) {
        console.error('[Native] Parse error:', err);
      }
    }
  });

  process.stdin.on('end', () => {
    console.log('[Native] Browser disconnected native channel. Exiting.');
    process.exit(0);
  });

  sendNativeMessage({ status: 'READY' });
}

// ============================================================================
// MODE 2: WEBSOCKET SERVER (Localhost only, RFC 6455)
// ============================================================================
const activeSockets = new Set();
let disconnectGraceTimer = null;

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.url === '/health' || req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      status: 'online',
      discordConnected: discord.connected,
      activeClients: activeSockets.size,
      version: '1.0.0'
    }));
    return;
  }

  res.writeHead(404);
  res.end();
});

// WebSocket RFC 6455 Upgrade Handler
server.on('upgrade', (req, socket, head) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.destroy();
    return;
  }

  const acceptKey = crypto
    .createHash('sha1')
    .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
    .digest('base64');

  const headers = [
    'HTTP/1.1 101 Switching Protocols',
    'Upgrade: websocket',
    'Connection: Upgrade',
    `Sec-WebSocket-Accept: ${acceptKey}`
  ];

  socket.write(headers.join('\r\n') + '\r\n\r\n');
  activeSockets.add(socket);

  // Cancel any pending disconnect clear timer (prevents presence flickering)
  if (disconnectGraceTimer) {
    clearTimeout(disconnectGraceTimer);
    disconnectGraceTimer = null;
  }

  console.log(`[WebSocket] Browser extension connected! (Active: ${activeSockets.size})`);

  let frameBuffer = Buffer.alloc(0);

  socket.on('data', async (chunk) => {
    frameBuffer = Buffer.concat([frameBuffer, chunk]);

    while (frameBuffer.length >= 2) {
      const firstByte = frameBuffer[0];
      const secondByte = frameBuffer[1];

      const opcode = firstByte & 0x0f;
      const isMasked = (secondByte & 0x80) !== 0;
      let payloadLength = secondByte & 0x7f;

      let offset = 2;

      if (payloadLength === 126) {
        if (frameBuffer.length < 4) break;
        payloadLength = frameBuffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLength === 127) {
        if (frameBuffer.length < 10) break;
        payloadLength = Number(frameBuffer.readBigUInt64BE(2));
        offset = 10;
      }

      let maskingKey = null;
      if (isMasked) {
        if (frameBuffer.length < offset + 4) break;
        maskingKey = frameBuffer.subarray(offset, offset + 4);
        offset += 4;
      }

      if (frameBuffer.length < offset + payloadLength) {
        break;
      }

      let payload = frameBuffer.subarray(offset, offset + payloadLength);
      frameBuffer = frameBuffer.subarray(offset + payloadLength);

      if (isMasked && maskingKey) {
        const unmasked = Buffer.alloc(payloadLength);
        for (let i = 0; i < payloadLength; i++) {
          unmasked[i] = payload[i] ^ maskingKey[i % 4];
        }
        payload = unmasked;
      }

      // Handle OpCodes
      if (opcode === 0x8) { // Close
        socket.end();
        break;
      } else if (opcode === 0x9) { // Ping
        sendWsFrame(socket, 0xa, payload); // Pong
      } else if (opcode === 0x1) { // Text frame
        try {
          const msg = JSON.parse(payload.toString('utf8'));
          await handleExtensionMessage(msg);
        } catch (e) {
          console.error('[WebSocket] JSON Parse error:', e.message);
        }
      }
    }
  });

  socket.on('close', () => {
    activeSockets.delete(socket);
    console.log(`[WebSocket] Browser extension idle/disconnected. (Remaining: ${activeSockets.size})`);

    // 15-second grace period: Avoid clearing presence during MV3 service worker sleeps or tab transitions
    if (activeSockets.size === 0) {
      if (disconnectGraceTimer) clearTimeout(disconnectGraceTimer);
      disconnectGraceTimer = setTimeout(() => {
        disconnectGraceTimer = null;
        if (activeSockets.size === 0) {
          console.log('[Companion] No active browser connections for 15s. Clearing Discord presence.');
          discord.clearActivity();
        }
      }, 15000);
    }
  });

  socket.on('error', () => {
    activeSockets.delete(socket);
  });
});

function sendWsFrame(socket, opcode, payloadBuf) {
  try {
    const payloadLen = payloadBuf.length;
    let header;

    if (payloadLen <= 125) {
      header = Buffer.alloc(2);
      header[0] = 0x80 | (opcode & 0x0f);
      header[1] = payloadLen;
    } else if (payloadLen <= 65535) {
      header = Buffer.alloc(4);
      header[0] = 0x80 | (opcode & 0x0f);
      header[1] = 126;
      header.writeUInt16BE(payloadLen, 2);
    } else {
      header = Buffer.alloc(10);
      header[0] = 0x80 | (opcode & 0x0f);
      header[1] = 127;
      header.writeBigUInt64BE(BigInt(payloadLen), 2);
    }

    socket.write(Buffer.concat([header, payloadBuf]));
  } catch (e) {}
}

async function handleExtensionMessage(msg) {
  if (!msg || typeof msg !== 'object' || !msg.cmd) return;

  if (msg.cmd === 'PING') {
    // Keepalive ping from extension
    return;
  }

  if (msg.cmd === 'SET_ACTIVITY') {
    if (msg.clientId && msg.clientId.trim() && msg.clientId !== discord.clientId && msg.clientId !== '1205001234567890123') {
      await discord.connect(msg.clientId).catch(() => {});
    }
    const act = msg.activity;
    console.log('[RPC Update]', act ? `${act.details || 'Browsing'} - ${act.state || ''}` : 'Activity cleared');
    discord.setActivity(act);
  } else if (msg.cmd === 'CLEAR_ACTIVITY') {
    console.log('[RPC Clear] Activity cleared');
    discord.clearActivity();
  }
}

// Bind to 127.0.0.1 (Localhost Only)
server.listen(PORT, '127.0.0.1', () => {
  console.log(`[Server] Companion Server listening on http://127.0.0.1:${PORT}`);
  console.log(`[Server] WebSocket bridge active on ws://127.0.0.1:${PORT}`);
  console.log('Extension is ready to connect automatically!\n');
});

// Handle immediate shutdown on Ctrl+C
process.on('SIGINT', () => {
  console.log('\n[Companion] Shutting down companion...');
  try { discord.clearActivity(); } catch (e) {}
  try { discord.cleanup(); } catch (e) {}
  process.exit(0);
});

process.on('SIGTERM', () => {
  process.exit(0);
});
