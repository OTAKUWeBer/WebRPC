# Discord Rich Presence Browser Extension 🌐🎮

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-success.svg)](https://developer.chrome.com/docs/extensions/mv3/intro/)
[![Firefox](https://img.shields.io/badge/Firefox-109%2B-orange.svg)](https://addons.mozilla.org)
[![Chromium](https://img.shields.io/badge/Chromium-Edge%20%7C%20Chrome%20%7C%20Brave-blue.svg)](https://www.google.com/chrome)
[![License: MIT](https://img.shields.io/badge/License-MIT-purple.svg)](LICENSE)

A modern, production-grade **WebExtension (Manifest V3)** for **Firefox** and **Chrome/Chromium** (Edge, Brave, Opera, Vivaldi) that automatically broadcasts your active web browsing, video playback, anime streaming, and developer activity directly to your **Discord Rich Presence (RPC)** profile.

```
┌──────────────────────────────────────────────────────────┐
│  🌐 Web Browser (Firefox / Chrome / Edge / Brave)        │
│  ├─ Smart Parsers (YouTube, Yumezone, GitHub, etc.)      │
│  ├─ Glassmorphism Popup & Live Discord Preview           │
│  └─ Background Worker (Tab & Privacy Engine)             │
└────────────────────────────┬─────────────────────────────┘
                             │  WebSocket / Native IPC
                             ▼
┌──────────────────────────────────────────────────────────┐
│  ⚡ Local Companion Bridge (ws://127.0.0.1:3020)          │
│  └─ Direct Discord Desktop IPC (\\.\pipe\discord-ipc-0)  │
└────────────────────────────┬─────────────────────────────┘
                             │  OpCode 1: SET_ACTIVITY
                             ▼
┌──────────────────────────────────────────────────────────┐
│  🎮 Discord Desktop Client (Rich Presence Live Profile)  │
└──────────────────────────────────────────────────────────┘
```

---

## ✨ Features & Supported Sites

### 🎯 Official Brand Parsers & Rich Metadata

| Site / Service | Official Icon | Parsed Activity & Capabilities |
| :--- | :---: | :--- |
| **YouTube** | ![YouTube](src/assets/youtube.svg) | Video title, Channel creator, Play/Pause state, Live timestamp & progress bar, "Watch Video" button. |
| **Yumezone (`yumezone.live`)** | ![Yumezone](src/assets/yumezone.png) | Anime Series title, Current Episode (*Episode 12*), Episode subtitle, media player progress bar, Manga reader chapter, "Watch on Yumezone" button. |
| **HiAnime (`hianime.to`)** | ![HiAnime](src/assets/hianime.svg) | Anime title, active episode number, video streaming progress bar, "Watch on HiAnime" button. |
| **ChatGPT / OpenAI** | ![ChatGPT](src/assets/chatgpt.svg) | AI Prompting state, topic summary, generation indicator. |
| **GitHub** | ![GitHub](src/assets/github.svg) | Repository (`owner/repo`), active branch, code file, issue number, PR title, commit history, "View Repository" button. |
| **Twitch** | ![Twitch](src/assets/twitch.svg) | Streamer handle, category / game, stream title, Live indicator, "Watch Stream" button. |
| **Spotify Web** | ![Spotify](src/assets/spotify.svg) | Song title, Artist name, album, Play/Pause state, "Listen on Spotify" button. |
| **Reddit** | ![Reddit](src/assets/reddit.svg) | Community subreddit (`r/...`), post thread title, frontpage browsing, "View Post" button. |
| **Netflix** | ![Netflix](src/assets/netflix.svg) | Show / Movie title, viewing status. |
| **Crunchyroll** | ![Crunchyroll](src/assets/crunchyroll.svg) | Anime episode title, watching status. |
| **Unknown / Other Sites** | ![Unknown](src/assets/unknown.svg) | Clean question mark (`?`) fallback icon, sanitized page title, domain name, reading duration. |

---

## 🔒 Security & Performance Guarantees (10/10 Audit)

- **Localhost-Only Binding**: The companion daemon binds strictly to `127.0.0.1` (never exposed to public interfaces or LAN).
- **URL & Parameter Sanitization**: Sensitive tokens, password query parameters, and internal session identifiers are stripped before dispatching to Discord.
- **Button Security**: Only `https://` or `http://` URLs are permitted on Discord presence buttons (preventing `javascript:` or malicious URI handlers).
- **Incognito Shield**: Automatic presence pause when the active tab is inside an Incognito / Private browsing window.
- **Zero Memory Leaks**:
  - Closed tabs are purged immediately from internal tracking maps (`onRemoved`).
  - Content script `MutationObserver` is debounced and automatically disconnected on `beforeunload`.
  - Event listeners on `<video>` and `<audio>` use passive event handlers.
- **Rate-Limiting Protection**: Debounced queue respecting Discord's RPC rate limits (~1 update per 3.5–15 seconds).

---

## 🚀 Quick Start Guide

### Step 1: Build the Extension

Ensure [Node.js](https://nodejs.org) is installed on your computer.

```bash
# Clone the repository
cd FireFox-Discord-rpc

# Build extension packages for both Chrome and Firefox
node scripts/build.js
```

This generates:
- `dist/chrome/` (Ready for Google Chrome, Brave, Microsoft Edge, Opera)
- `dist/firefox/` (Ready for Mozilla Firefox)

---

### Step 2: Load Extension in Your Browser

#### 🌐 Google Chrome / Brave / Edge / Opera:
1. Open your browser and navigate to `chrome://extensions` (or `edge://extensions` / `brave://extensions`).
2. Toggle on **Developer mode** in the top-right corner.
3. Click **Load unpacked**.
4. Select the `dist/chrome` folder in this repository.

#### 🦊 Mozilla Firefox:
1. Open Firefox and navigate to `about:debugging#/runtime/this-firefox`.
2. Click **Load Temporary Add-on...**.
3. Select `dist/firefox/manifest.json`.

---

### Step 3: Start the Companion Bridge

> **Requirement**: Your **Discord Desktop Client** must be running.

#### 🪟 Windows:
Double-click `start-companion.bat` or run:
```bash
node companion/server.js
```

#### 🍎 macOS / 🐧 Linux:
```bash
chmod +x start-companion.sh
./start-companion.sh
```

*(Optional: If you prefer Python, you can run `python companion/server.py`)*

Once started, the extension popup will turn **🟢 Connected** and your Discord profile will update in real time!

---

## 🖥️ Live Discord Status Preview & UI

Click the extension icon in your browser toolbar to access the **Glassmorphism Popup**:
- **Live Discord Preview Card**: Shows the exact visual layout and buttons displayed on Discord.
- **Master Switch**: Pause or resume Rich Presence broadcasting with one click.
- **Privacy Mode**: Hide specific page titles and only show the domain name.
- **Blacklist Domain**: Instantly prevent the current domain from appearing on Discord.
- **Settings Dashboard (`⚙️ Settings`)**: Configure custom Application Client IDs, domain whitelist/blacklist, and timestamp preferences.

---

## 🎨 Custom Discord Application Setup (Optional)

To show your own custom app name on Discord:

1. Visit the [Discord Developer Portal](https://discord.com/developers/applications).
2. Click **New Application** and enter your desired name (e.g. *Antigravity Browser*).
3. Copy your **Application ID / Client ID**.
4. Open the extension's **⚙️ Settings** page and paste your ID into **Custom Application Client ID**.
5. Under **Rich Presence -> Art Assets** in the Discord Portal, upload your desired icons matching the asset keys (`youtube_logo`, `yumezone_logo`, `github_logo`, etc.).

---

## 📁 Repository Structure

```
FireFox-Discord-rpc/
├── companion/                 # Discord IPC Local Bridge
│   ├── discord-ipc.js         # Zero-dependency Windows Named Pipe & Unix socket client
│   ├── server.js              # Node.js WebSocket & Native Messaging Server
│   └── server.py              # Python daemon equivalent
├── dist/                      # Production-ready unpacked extension builds
│   ├── chrome/                # Chrome / Chromium Manifest V3 build
│   └── firefox/               # Mozilla Firefox Manifest V3 build
├── scripts/                   # Tooling & build pipeline
│   ├── build.js               # Cross-browser compilation pipeline
│   ├── download-logos.js      # Official SVG icon sync tool
│   ├── generate-icons.js      # PNG/SVG asset generator
│   └── sync-yumezone-logo.js  # Yumezone asset importer
├── src/                       # Extension Source Code
│   ├── assets/                # Official brand SVGs & PNGs
│   ├── background/            # Background service worker
│   ├── content/               # DOM & media observers
│   ├── lib/                   # Polyfill, constants, and typed storage
│   ├── options/               # Full preferences dashboard
│   ├── parsers/               # YouTube, Yumezone, GitHub, HiAnime, ChatGPT, etc.
│   └── popup/                 # Sleek popup with live Discord preview
├── start-companion.bat        # 1-Click launcher (Windows)
├── start-companion.sh         # 1-Click launcher (macOS/Linux)
└── README.md                  # Comprehensive Documentation
```

---

## 📄 License

MIT License. Designed with care and crafted for high performance.
