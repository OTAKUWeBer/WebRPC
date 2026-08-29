/**
 * Discord RPC Constants & Default Settings
 */
(function (global) {
  const RPC_CONSTANTS = {
    // User's Registered Discord Application Client ID
    DEFAULT_CLIENT_ID: '1543366502109937775',
    FALLBACK_CLIENT_ID: '1543366502109937775',

    // Local Companion WebSocket Bridge
    COMPANION_WS_URL: 'ws://127.0.0.1:3020',
    NATIVE_HOST_NAME: 'com.antigravity.browser_discord_rpc',

    // Rate Limiting & Throttling
    MIN_UPDATE_INTERVAL_MS: 3500, // Discord enforces 1 update / 15 sec on raw presence, but 3.5s is safe for local buffer
    IDLE_TIMEOUT_MS: 300000, // 5 minutes inactivity

    // Supported Presets & Built-in Key Mappings
    PRESETS: {
      YOUTUBE: {
        id: 'youtube',
        name: 'YouTube',
        matches: ['youtube.com', 'youtu.be'],
        largeImage: 'youtube_logo',
        largeText: 'YouTube'
      },
      TWITCH: {
        id: 'twitch',
        name: 'Twitch',
        matches: ['twitch.tv'],
        largeImage: 'twitch_logo',
        largeText: 'Twitch'
      },
      GITHUB: {
        id: 'github',
        name: 'GitHub',
        matches: ['github.com', 'gist.github.com'],
        largeImage: 'github_logo',
        largeText: 'GitHub'
      },
      CHATGPT: {
        id: 'chatgpt',
        name: 'ChatGPT',
        matches: ['chatgpt.com', 'chat.openai.com'],
        largeImage: 'chatgpt_logo',
        largeText: 'ChatGPT'
      },
      REDDIT: {
        id: 'reddit',
        name: 'Reddit',
        matches: ['reddit.com'],
        largeImage: 'reddit_logo',
        largeText: 'Reddit'
      },
      SPOTIFY: {
        id: 'spotify',
        name: 'Spotify Web',
        matches: ['open.spotify.com'],
        largeImage: 'spotify_logo',
        largeText: 'Spotify'
      },
      NETFLIX: {
        id: 'netflix',
        name: 'Netflix',
        matches: ['netflix.com'],
        largeImage: 'netflix_logo',
        largeText: 'Netflix'
      },
      HIANIME: {
        id: 'hianime',
        name: 'HiAnime',
        matches: ['hianime.to', 'aniwatch.to', 'zoro.to'],
        largeImage: 'hianime_logo',
        largeText: 'HiAnime'
      },
      YUMEZONE: {
        id: 'yumezone',
        name: 'Yumezone',
        matches: ['yumezone.live', 'yumezone.net', 'yumezone.org'],
        largeImage: 'yumezone_logo',
        largeText: 'Yumezone'
      },
      GENERIC: {
        id: 'generic',
        name: 'Web Browser',
        largeImage: 'unknown_icon',
        largeText: 'Browsing the Web'
      }
    },

    // Default User Preferences
    DEFAULT_SETTINGS: {
      enabled: true,
      connectionMode: 'websocket', // 'websocket' | 'native'
      wsPort: 3020,
      customClientId: '',
      showButtons: true,
      showElapsedTime: true,
      showSiteDetails: true,
      privacyMode: false, // If true, only shows domain name e.g. "Browsing wikipedia.org"
      incognitoDisabled: true, // Disable presence when in incognito / private window
      idleDetection: true,
      blacklist: [
        'bank',
        'account.google.com',
        'login.live.com',
        'auth0.com',
        'identity',
        'password',
        'localhost',
        '127.0.0.1'
      ],
      whitelistOnly: false,
      whitelist: []
    }
  };

  global.RPC_CONSTANTS = RPC_CONSTANTS;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = RPC_CONSTANTS;
  }
})(typeof self !== 'undefined' ? self : this);
