/**
 * Background Service Worker / Coordinator for Discord RPC
 * Cross-platform support for Chrome MV3 & Firefox MV3
 */

if (typeof importScripts === 'function') {
  try {
    importScripts(
      '../lib/browser-polyfill.js',
      '../lib/rpc-constants.js',
      '../lib/storage.js',
      '../parsers/youtube.js',
      '../parsers/twitch.js',
      '../parsers/github.js',
      '../parsers/chatgpt.js',
      '../parsers/hianime.js',
      '../parsers/yumezone.js',
      '../parsers/reddit.js',
      '../parsers/spotify.js',
      '../parsers/generic.js',
      '../parsers/parser-manager.js'
    );
  } catch (e) {
    console.error('[Background] importScripts error:', e);
  }
}

class DiscordRPCBackground {
  constructor() {
    this.ws = null;
    this.nativePort = null;
    this.connectionState = 'DISCONNECTED';
    this.currentActivity = null;
    this.activeTabId = null;
    this.tabStartTimes = new Map();
    this.throttleTimer = null;
    this.pendingUpdate = null;
    this.lastSentTimestamp = 0;
    this.reconnectTimer = null;

    this.init();
  }

  async init() {
    console.log('[Background] Initializing Discord RPC Service Worker...');
    this.setupListeners();
    this.connectBridge();
    this.updateActiveTab();
  }

  setupListeners() {
    const api = (typeof browserAPI !== 'undefined' ? browserAPI : (typeof chrome !== 'undefined' ? chrome : {}));

    // Tab Activation Listener (User clicked another tab)
    if (api.tabs && api.tabs.onActivated) {
      api.tabs.onActivated.addListener(async (activeInfo) => {
        this.activeTabId = activeInfo.tabId;
        await this.handleTabChange(activeInfo.tabId);
      });
    }

    // Tab Update Listener (URL navigated or title changed)
    if (api.tabs && api.tabs.onUpdated) {
      api.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
        if (tab && tab.active) {
          this.activeTabId = tabId;
          await this.handleTabChange(tabId);
        }
      });
    }

    // Tab Removed Listener (User closed tab)
    if (api.tabs && api.tabs.onRemoved) {
      api.tabs.onRemoved.addListener(async (tabId) => {
        this.tabStartTimes.delete(tabId);
        if (this.activeTabId === tabId) {
          this.activeTabId = null;
          // Immediately switch to the new active tab
          setTimeout(() => this.updateActiveTab(), 100);
        }
      });
    }

    // Window Focus Listener (User switched between browser windows)
    if (api.windows && api.windows.onFocusChanged) {
      api.windows.onFocusChanged.addListener(async (windowId) => {
        if (windowId !== -1) {
          await this.updateActiveTab();
        }
      });
    }

    // Message Listener from Popup / Options / Content Script
    if (api.runtime && api.runtime.onMessage) {
      api.runtime.onMessage.addListener((message, sender, sendResponse) => {
        this.handleMessage(message, sender, sendResponse);
        return true;
      });
    }
  }

  async handleMessage(message, sender, sendResponse) {
    if (!message || !message.type) return;

    switch (message.type) {
      case 'GET_STATUS':
        sendResponse({
          connectionState: this.connectionState,
          activity: this.currentActivity,
          activeTabId: this.activeTabId
        });
        break;

      case 'ACTIVITY_UPDATED':
        if (sender.tab && sender.tab.active) {
          this.activeTabId = sender.tab.id;
          this.scheduleActivityUpdate(message.activity, sender.tab);
        }
        sendResponse({ ok: true });
        break;

      case 'SETTINGS_CHANGED':
        const settings = await StorageManager.getSettings();
        if (!settings.enabled) {
          this.clearActivity();
        } else {
          this.updateActiveTab();
        }
        sendResponse({ ok: true });
        break;

      case 'RECONNECT_BRIDGE':
        this.connectBridge(true);
        sendResponse({ ok: true });
        break;

      default:
        sendResponse({ error: 'Unknown message type' });
    }
  }

  // Connect to Local Companion Bridge
  async connectBridge(force = false) {
    const settings = await StorageManager.getSettings();
    if (!settings.enabled) return;

    if (settings.connectionMode === 'native') {
      this.connectNativeHost();
    } else {
      this.connectWebSocket(settings.wsPort || 3020, force);
    }
  }

  connectWebSocket(port = 3020, force = false) {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING) && !force) {
      return;
    }

    if (this.ws) {
      try { this.ws.close(); } catch (e) {}
      this.ws = null;
    }

    this.setConnectionState('CONNECTING');
    const wsUrl = `ws://127.0.0.1:${port}`;

    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log(`[Background] Connected to Companion Server on ${wsUrl}`);
        this.setConnectionState('CONNECTED');
        if (this.reconnectTimer) {
          clearTimeout(this.reconnectTimer);
          this.reconnectTimer = null;
        }

        // Start 20s Keepalive Heartbeat to prevent MV3 idle disconnects
        if (this.heartbeatTimer) clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = setInterval(() => {
          if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ cmd: 'PING' }));
          }
        }, 20000);

        this.updateActiveTab();
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'STATUS') {
            console.log('[Background] Companion Status:', data);
          }
        } catch (e) {}
      };

      this.ws.onclose = () => {
        console.warn('[Background] WebSocket disconnected from Companion.');
        this.setConnectionState('DISCONNECTED');
        this.scheduleReconnect(port);
      };

      this.ws.onerror = (err) => {
        console.warn('[Background] WebSocket connection error:', err);
        this.setConnectionState('DISCONNECTED');
      };
    } catch (err) {
      console.error('[Background] Failed to instantiate WebSocket:', err);
      this.setConnectionState('DISCONNECTED');
      this.scheduleReconnect(port);
    }
  }

  connectNativeHost() {
    const api = (typeof browserAPI !== 'undefined' ? browserAPI : (typeof chrome !== 'undefined' ? chrome : {}));
    if (!api.runtime || !api.runtime.connectNative) {
      return this.connectWebSocket();
    }

    try {
      this.setConnectionState('CONNECTING');
      this.nativePort = api.runtime.connectNative(RPC_CONSTANTS.NATIVE_HOST_NAME);

      this.nativePort.onMessage.addListener((msg) => {
        if (msg.status === 'READY') {
          this.setConnectionState('CONNECTED');
          this.updateActiveTab();
        }
      });

      this.nativePort.onDisconnect.addListener(() => {
        this.setConnectionState('DISCONNECTED');
        this.nativePort = null;
      });

      this.setConnectionState('CONNECTED');
    } catch (err) {
      this.setConnectionState('DISCONNECTED');
    }
  }

  scheduleReconnect(port) {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connectWebSocket(port);
    }, 5000);
  }

  setConnectionState(state) {
    this.connectionState = state;
    StorageManager.setPresenceState({
      connectionState: this.connectionState,
      activity: this.currentActivity,
      updatedAt: Date.now()
    });
  }

  async updateActiveTab() {
    const api = (typeof browserAPI !== 'undefined' ? browserAPI : (typeof chrome !== 'undefined' ? chrome : {}));
    // Use lastFocusedWindow to get the exact focused window
    const tabs = await api.tabs.query({ active: true, lastFocusedWindow: true });
    if (tabs && tabs.length > 0) {
      this.activeTabId = tabs[0].id;
      await this.handleTabChange(tabs[0].id);
    } else {
      this.clearActivity();
    }
  }

  async handleTabChange(tabId) {
    const api = (typeof browserAPI !== 'undefined' ? browserAPI : (typeof chrome !== 'undefined' ? chrome : {}));
    const settings = await StorageManager.getSettings();

    if (!settings.enabled) {
      this.clearActivity();
      return;
    }

    const tab = await api.tabs.get(tabId);
    if (!tab || !tab.url) {
      return;
    }

    // Incognito check
    if (tab.incognito && settings.incognitoDisabled) {
      this.clearActivity();
      return;
    }

    // Ignore browser internal schemes
    if (/^(chrome|about|edge|moz-extension|chrome-extension|view-source):/i.test(tab.url)) {
      this.clearActivity();
      return;
    }

    // Check blacklist / whitelist
    const isBlocked = await StorageManager.isDomainBlocked(tab.url, settings);
    if (isBlocked) {
      this.clearActivity();
      return;
    }

    // Track elapsed time per tab
    if (!this.tabStartTimes.has(tabId)) {
      this.tabStartTimes.set(tabId, Math.floor(Date.now() / 1000));
    }
    const tabStart = this.tabStartTimes.get(tabId);

    // Ask content script for rich activity or parse locally
    let activity = null;
    try {
      const response = await api.tabs.sendMessage(tabId, {
        type: 'GET_ACTIVITY',
        settings: settings
      });
      if (response && response.activity) {
        activity = response.activity;
      }
    } catch (e) {
      // Content script may not be injected or ready, fallback to URL/Title parser
    }

    if (!activity) {
      const mockDoc = {
        title: tab.title || '',
        querySelector: () => null,
        querySelectorAll: () => []
      };
      activity = ParserManager.parse(mockDoc, tab.url, settings);
    }

    if (activity) {
      // Attach timestamp if not already provided by media playback
      if (!activity.timestamps && settings.showElapsedTime) {
        activity.timestamps = {
          start: tabStart
        };
      }

      // Strip buttons if disabled in settings
      if (!settings.showButtons && activity.buttons) {
        delete activity.buttons;
      }

      this.scheduleActivityUpdate(activity, tab);
    }
  }

  scheduleActivityUpdate(activity, tab) {
    this.pendingUpdate = { activity, tab };

    const now = Date.now();
    const elapsedSinceLast = now - this.lastSentTimestamp;
    const minInterval = 1000; // 1s throttle for instant responsive tab changes

    if (elapsedSinceLast >= minInterval) {
      this.flushPendingUpdate();
    } else if (!this.throttleTimer) {
      const remainingTime = minInterval - elapsedSinceLast;
      this.throttleTimer = setTimeout(() => {
        this.throttleTimer = null;
        this.flushPendingUpdate();
      }, remainingTime);
    }
  }

  async flushPendingUpdate() {
    if (!this.pendingUpdate) return;
    const { activity } = this.pendingUpdate;
    this.pendingUpdate = null;
    this.lastSentTimestamp = Date.now();

    this.currentActivity = activity;
    await StorageManager.setPresenceState({
      connectionState: this.connectionState,
      activity: this.currentActivity,
      updatedAt: Date.now()
    });

    this.sendToCompanion({
      cmd: 'SET_ACTIVITY',
      activity: activity
    });
  }

  clearActivity() {
    this.currentActivity = null;
    StorageManager.setPresenceState({
      connectionState: this.connectionState,
      activity: null,
      updatedAt: Date.now()
    });
    this.sendToCompanion({
      cmd: 'CLEAR_ACTIVITY'
    });
  }

  async sendToCompanion(payload) {
    const settings = await StorageManager.getSettings();
    if (settings.customClientId && settings.customClientId.trim() && settings.customClientId !== '1205001234567890123') {
      payload.clientId = settings.customClientId.trim();
    }

    if (this.connectionState === 'CONNECTED') {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify(payload));
      } else if (this.nativePort) {
        this.nativePort.postMessage(payload);
      }
    }
  }
}

// Instantiate Background Worker
const discordRPC = new DiscordRPCBackground();
