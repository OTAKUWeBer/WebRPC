/**
 * Popup UI Controller
 */
document.addEventListener('DOMContentLoaded', async () => {
  const browserAPI = window.browserAPI || (typeof chrome !== 'undefined' ? chrome : {});
  const statusBadge = document.getElementById('statusBadge');
  const statusText = document.getElementById('statusText');
  const masterToggle = document.getElementById('masterToggle');
  const toggleDesc = document.getElementById('toggleDesc');

  // Preview elements
  const previewAppName = document.getElementById('previewAppName');
  const previewDetails = document.getElementById('previewDetails');
  const previewState = document.getElementById('previewState');
  const previewTime = document.getElementById('previewTime');
  const previewLargeImage = document.getElementById('previewLargeImage');
  const previewSmallWrapper = document.getElementById('previewSmallWrapper');
  const previewSmallImage = document.getElementById('previewSmallImage');
  const previewButtons = document.getElementById('previewButtons');
  const previewBtn1 = document.getElementById('previewBtn1');

  // Quick Action Buttons
  const togglePrivacyBtn = document.getElementById('togglePrivacyBtn');
  const privacyBtnLabel = document.getElementById('privacyBtnLabel');
  const blockDomainBtn = document.getElementById('blockDomainBtn');
  const blockBtnLabel = document.getElementById('blockBtnLabel');
  const openOptionsBtn = document.getElementById('openOptionsBtn');
  const disconnectedNotice = document.getElementById('disconnectedNotice');
  const retryConnectBtn = document.getElementById('retryConnectBtn');

  let currentSettings = await StorageManager.getSettings();
  let currentTab = null;
  let timerInterval = null;

  // Initialize UI with settings
  masterToggle.checked = currentSettings.enabled;
  updatePrivacyButtonUI(currentSettings.privacyMode);

  // Get active tab info
  const tabs = await browserAPI.tabs.query({ active: true, currentWindow: true });
  if (tabs && tabs.length > 0) {
    currentTab = tabs[0];
    updateBlockButtonUI();
  }

  // Poll / Listen for background updates
  await updateState();
  setInterval(updateState, 2000);

  async function updateState() {
    try {
      const response = await browserAPI.runtime.sendMessage({ type: 'GET_STATUS' });
      if (response) {
        updateConnectionBadge(response.connectionState);
        renderPresencePreview(response.activity, response.connectionState);
      }
    } catch (e) {
      const presenceState = await StorageManager.getPresenceState();
      if (presenceState) {
        updateConnectionBadge(presenceState.connectionState);
        renderPresencePreview(presenceState.activity, presenceState.connectionState);
      }
    }
  }

  function updateConnectionBadge(state) {
    statusBadge.className = 'status-badge';
    if (state === 'CONNECTED') {
      statusBadge.classList.add('connected');
      statusText.textContent = 'Connected';
      disconnectedNotice.classList.add('hidden');
    } else if (state === 'CONNECTING') {
      statusText.textContent = 'Connecting';
      disconnectedNotice.classList.add('hidden');
    } else {
      statusBadge.classList.add('disconnected');
      statusText.textContent = 'Offline';
      disconnectedNotice.classList.remove('hidden');
    }
  }

  function renderPresencePreview(activity, connectionState) {
    if (!currentSettings.enabled || !activity || connectionState === 'DISCONNECTED') {
      previewAppName.textContent = 'Web Browser';
      previewDetails.textContent = currentSettings.enabled ? 'Browsing the Web' : 'Discord RPC Disabled';
      previewState.textContent = currentSettings.enabled ? 'Waiting for activity...' : 'Turn on switch to broadcast';
      previewTime.textContent = '';
      previewLargeImage.src = '../assets/unknown.svg';
      previewSmallWrapper.style.display = 'none';
      previewButtons.style.display = 'none';
      if (timerInterval) clearInterval(timerInterval);
      return;
    }

    // App Name & Details
    previewAppName.textContent = activity.largeImageText || 'Web Browser';
    previewDetails.textContent = activity.details || 'Browsing';
    previewState.textContent = activity.state || '';

    // Official Real Brand SVG Icons mapping
    const officialLogoMap = {
      youtube_logo: '../assets/youtube.svg',
      chatgpt_logo: '../assets/chatgpt.svg',
      github_logo: '../assets/github.svg',
      twitch_logo: '../assets/twitch.svg',
      spotify_logo: '../assets/spotify.svg',
      reddit_logo: '../assets/reddit.svg',
      netflix_logo: '../assets/netflix.svg',
      crunchyroll_logo: '../assets/crunchyroll.svg',
      hianime_logo: '../assets/hianime.svg',
      yumezone_logo: '../assets/yumezone.png',
      x_logo: '../assets/x.svg',
      discord_logo: '../assets/discord.svg',
      unknown_icon: '../assets/unknown.svg',
      browser_logo: '../assets/unknown.svg'
    };

    previewLargeImage.src = officialLogoMap[activity.largeImageKey] || '../assets/unknown.svg';

    if (activity.smallImageKey && activity.smallImageKey !== 'unknown_icon') {
      previewSmallWrapper.style.display = 'flex';
      previewSmallImage.src = (activity.smallImageKey === 'play_icon' || activity.smallImageKey === 'live_icon')
        ? '../assets/icon-32.png'
        : '../assets/discord.svg';
    } else {
      previewSmallWrapper.style.display = 'none';
    }

    // Buttons
    if (activity.buttons && activity.buttons.length > 0 && currentSettings.showButtons) {
      previewButtons.style.display = 'flex';
      previewBtn1.textContent = activity.buttons[0].label;
    } else {
      previewButtons.style.display = 'none';
    }

    // Timestamp
    if (activity.timestamps && activity.timestamps.start) {
      if (timerInterval) clearInterval(timerInterval);
      const updateTimer = () => {
        const elapsedSecs = Math.max(0, Math.floor(Date.now() / 1000) - activity.timestamps.start);
        const mins = Math.floor(elapsedSecs / 60).toString().padStart(2, '0');
        const secs = (elapsedSecs % 60).toString().padStart(2, '0');
        previewTime.textContent = `${mins}:${secs} elapsed`;
      };
      updateTimer();
      timerInterval = setInterval(updateTimer, 1000);
    } else {
      previewTime.textContent = '';
      if (timerInterval) clearInterval(timerInterval);
    }
  }

  // Master Toggle Event
  masterToggle.addEventListener('change', async () => {
    currentSettings.enabled = masterToggle.checked;
    await StorageManager.saveSettings({ enabled: currentSettings.enabled });
    toggleDesc.textContent = currentSettings.enabled ? 'Broadcasting active tab to Discord' : 'Presence broadcasting paused';
    await browserAPI.runtime.sendMessage({ type: 'SETTINGS_CHANGED' });
    updateState();
  });

  // Privacy Toggle Event
  function updatePrivacyButtonUI(isPrivate) {
    if (isPrivate) {
      togglePrivacyBtn.classList.add('active');
      privacyBtnLabel.textContent = 'Privacy: ON';
    } else {
      togglePrivacyBtn.classList.remove('active');
      privacyBtnLabel.textContent = 'Privacy: OFF';
    }
  }

  togglePrivacyBtn.addEventListener('click', async () => {
    currentSettings.privacyMode = !currentSettings.privacyMode;
    await StorageManager.saveSettings({ privacyMode: currentSettings.privacyMode });
    updatePrivacyButtonUI(currentSettings.privacyMode);
    await browserAPI.runtime.sendMessage({ type: 'SETTINGS_CHANGED' });
    updateState();
  });

  // Blacklist Current Domain Event
  function updateBlockButtonUI() {
    if (!currentTab || !currentTab.url) return;
    try {
      const url = new URL(currentTab.url);
      const hostname = url.hostname.replace(/^www\./, '');
      const isBlocked = (currentSettings.blacklist || []).some(b => hostname.includes(b));
      if (isBlocked) {
        blockDomainBtn.classList.add('active');
        blockBtnLabel.textContent = `Unblock ${hostname.substring(0, 10)}...`;
      } else {
        blockDomainBtn.classList.remove('active');
        blockBtnLabel.textContent = `Block ${hostname.substring(0, 10)}...`;
      }
    } catch (e) {}
  }

  blockDomainBtn.addEventListener('click', async () => {
    if (!currentTab || !currentTab.url) return;
    try {
      const url = new URL(currentTab.url);
      const hostname = url.hostname.replace(/^www\./, '');
      let list = currentSettings.blacklist || [];

      if (list.includes(hostname)) {
        list = list.filter(item => item !== hostname);
      } else {
        list.push(hostname);
      }

      currentSettings.blacklist = list;
      await StorageManager.saveSettings({ blacklist: list });
      updateBlockButtonUI();
      await browserAPI.runtime.sendMessage({ type: 'SETTINGS_CHANGED' });
      updateState();
    } catch (e) {}
  });

  // Open Options Page
  openOptionsBtn.addEventListener('click', () => {
    if (browserAPI.runtime.openOptionsPage) {
      browserAPI.runtime.openOptionsPage();
    } else {
      window.open('../options/options.html');
    }
  });

  // Retry Connect
  retryConnectBtn.addEventListener('click', async () => {
    statusBadge.className = 'status-badge';
    statusText.textContent = 'Reconnecting...';
    await browserAPI.runtime.sendMessage({ type: 'RECONNECT_BRIDGE' });
    setTimeout(updateState, 1000);
  });
});
