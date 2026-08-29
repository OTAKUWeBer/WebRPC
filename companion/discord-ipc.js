const net = require('net');
const os = require('os');
const path = require('path');
const EventEmitter = require('events');

const OP_HANDSHAKE = 0;
const OP_FRAME = 1;
const OP_CLOSE = 2;
const OP_PING = 3;
const OP_PONG = 4;

// User's Registered Discord Application Client ID
const DEFAULT_CLIENT_ID = '1543366502109937775';

class DiscordIPC extends EventEmitter {
  constructor(clientId = DEFAULT_CLIENT_ID) {
    super();
    this.clientId = clientId;
    this.socket = null;
    this.connected = false;
    this.connecting = false;
    this.authenticated = false;
    this.buffer = Buffer.alloc(0);
    this.pendingActivity = null;
  }

  getSocketPaths(id = 0) {
    if (process.platform === 'win32') {
      return [
        `\\\\?\\pipe\\discord-ipc-${id}`,
        `\\\\.\\pipe\\discord-ipc-${id}`
      ];
    }
    const env = process.env;
    const prefixes = [env.XDG_RUNTIME_DIR, env.TMPDIR, env.TMP, env.TEMP, '/tmp'].filter(Boolean);
    return prefixes.map(p => path.join(p, `discord-ipc-${id}`));
  }

  async connect(clientId) {
    if (clientId && clientId.trim() && clientId.trim() !== '1205001234567890123') {
      if (this.clientId !== clientId.trim()) {
        this.clientId = clientId.trim();
        this.cleanup();
      }
    }

    if (this.connected || this.connecting) return;
    this.connecting = true;

    for (let i = 0; i < 10; i++) {
      const paths = this.getSocketPaths(i);
      for (const socketPath of paths) {
        try {
          await this.tryConnectSocket(socketPath);
          this.connecting = false;
          return;
        } catch (err) {}
      }
    }

    this.connecting = false;
    throw new Error('Could not find active Discord desktop client IPC pipe.');
  }

  tryConnectSocket(socketPath) {
    return new Promise((resolve, reject) => {
      const socket = net.createConnection(socketPath);

      const onConnect = () => {
        cleanupListeners();
        this.socket = socket;
        this.connected = true;
        this.setupSocket();
        this.sendHandshake();
        this.emit('connected');
        resolve();
      };

      const onError = (err) => {
        cleanupListeners();
        socket.destroy();
        reject(err);
      };

      const cleanupListeners = () => {
        socket.removeListener('connect', onConnect);
        socket.removeListener('error', onError);
      };

      socket.once('connect', onConnect);
      socket.once('error', onError);
    });
  }

  setupSocket() {
    this.socket.on('data', (chunk) => {
      this.buffer = Buffer.concat([this.buffer, chunk]);
      this.processBuffer();
    });

    this.socket.on('close', () => {
      this.cleanup();
      this.emit('disconnected');
    });

    this.socket.on('error', (err) => {
      this.cleanup();
      this.emit('error', err);
    });
  }

  sendHandshake() {
    const payload = JSON.stringify({
      v: 1,
      client_id: this.clientId
    });
    console.log(`[DiscordIPC] Handshake sent with App Client ID: ${this.clientId}`);
    this.send(OP_HANDSHAKE, payload);
  }

  processBuffer() {
    while (this.buffer.length >= 8) {
      const op = this.buffer.readInt32LE(0);
      const length = this.buffer.readInt32LE(4);

      if (this.buffer.length < 8 + length) {
        break;
      }

      const rawData = this.buffer.subarray(8, 8 + length);
      this.buffer = this.buffer.subarray(8 + length);

      try {
        const json = JSON.parse(rawData.toString('utf8'));
        this.handlePacket(op, json);
      } catch (err) {
        console.error('[DiscordIPC] JSON Parse error:', err);
      }
    }
  }

  handlePacket(op, data) {
    if (op === OP_FRAME) {
      if (data.cmd === 'DISPATCH' && data.evt === 'READY') {
        this.authenticated = true;
        console.log(`[DiscordIPC] Logged into Discord as: ${data.data?.user?.username || 'Discord User'} ✅`);
        this.emit('ready', data.data);

        // Flush any pending activity that was waiting for connection
        if (this.pendingActivity !== undefined) {
          this.setActivity(this.pendingActivity);
        }
      } else if (data.evt === 'ERROR') {
        console.error('[DiscordIPC Error from Discord]:', data.data?.message || JSON.stringify(data));
      } else if (data.cmd === 'SET_ACTIVITY') {
        if (data.evt === 'ERROR') {
          console.error('[DiscordIPC SetActivity Error]:', data.data?.message || JSON.stringify(data));
        } else {
          console.log('[DiscordIPC] Status successfully updated on Discord profile! 🎮✨');
        }
      }
      this.emit('message', data);
    } else if (op === OP_PING) {
      this.send(OP_PONG, JSON.stringify(data));
    } else if (op === OP_CLOSE) {
      this.cleanup();
      this.emit('close', data);
    }
  }

  send(op, payload) {
    if (!this.socket || !this.connected) return;
    try {
      const payloadBuf = Buffer.from(payload, 'utf8');
      const headerBuf = Buffer.alloc(8);

      headerBuf.writeInt32LE(op, 0);
      headerBuf.writeInt32LE(payloadBuf.length, 4);

      this.socket.write(Buffer.concat([headerBuf, payloadBuf]));
    } catch (e) {
      console.warn('[DiscordIPC] Socket write error:', e.message);
      this.cleanup();
      this.emit('disconnected');
    }
  }

  setActivity(activity) {
    this.pendingActivity = activity;

    if (!this.connected) {
      this.connect().catch(() => {});
      return;
    }

    let sanitizedButtons = undefined;
    if (activity && activity.buttons && Array.isArray(activity.buttons) && activity.buttons.length > 0) {
      const valid = activity.buttons
        .filter(b => b && b.url && /^https?:\/\//i.test(b.url))
        .slice(0, 2)
        .map(b => ({
          label: (b.label || 'Open Link').trim().substring(0, 32),
          url: b.url.trim()
        }));
      if (valid.length > 0) sanitizedButtons = valid;
    }

    const nonce = Date.now().toString();
    const packet = {
      cmd: 'SET_ACTIVITY',
      args: {
        pid: process.pid,
        activity: activity ? {
          details: activity.details ? String(activity.details).substring(0, 128) : undefined,
          state: activity.state ? String(activity.state).substring(0, 128) : undefined,
          timestamps: (activity.timestamps && (activity.timestamps.start || activity.timestamps.end)) ? activity.timestamps : undefined,
          assets: (activity.largeImageKey || activity.smallImageKey) ? {
            large_image: activity.largeImageKey ? String(activity.largeImageKey) : undefined,
            large_text: activity.largeImageText ? String(activity.largeImageText).substring(0, 128) : undefined,
            small_image: activity.smallImageKey ? String(activity.smallImageKey) : undefined,
            small_text: activity.smallImageText ? String(activity.smallImageText).substring(0, 128) : undefined
          } : undefined,
          buttons: sanitizedButtons,
          type: 0
        } : null
      },
      nonce: nonce
    };

    this.send(OP_FRAME, JSON.stringify(packet));
  }

  clearActivity() {
    this.setActivity(null);
  }

  cleanup() {
    this.connected = false;
    this.connecting = false;
    this.authenticated = false;
    if (this.socket) {
      try {
        this.socket.removeAllListeners();
        this.socket.destroy();
      } catch (e) {}
      this.socket = null;
    }
    this.buffer = Buffer.alloc(0);
  }
}

module.exports = DiscordIPC;
