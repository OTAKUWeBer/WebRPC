/**
 * Options Page Controller
 */
document.addEventListener('DOMContentLoaded', async () => {
  const browserAPI = window.browserAPI || (typeof chrome !== 'undefined' ? chrome : {});

  // Tab Navigation
  const navItems = document.querySelectorAll('.nav-item');
  const tabPanes = document.querySelectorAll('.tab-pane');

  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const tabId = item.getAttribute('data-tab');

      navItems.forEach(i => i.classList.remove('active'));
      tabPanes.forEach(p => p.classList.remove('active'));

      item.classList.add('active');
      const targetPane = document.getElementById(`tab-${tabId}`);
      if (targetPane) targetPane.classList.add('active');
    });
  });

  // Form elements
  const optEnabled = document.getElementById('optEnabled');
  const optCustomClientId = document.getElementById('optCustomClientId');
  const optPrivacyMode = document.getElementById('optPrivacyMode');
  const optIncognito = document.getElementById('optIncognito');
  const optElapsedTime = document.getElementById('optElapsedTime');
  const optButtons = document.getElementById('optButtons');
  const optConnectionMode = document.getElementById('optConnectionMode');
  const optWsPort = document.getElementById('optWsPort');

  // Blacklist elements
  const newBlacklistInput = document.getElementById('newBlacklistInput');
  const addBlacklistBtn = document.getElementById('addBlacklistBtn');
  const blacklistTags = document.getElementById('blacklistTags');

  // Action Buttons
  const saveSettingsBtn = document.getElementById('saveSettingsBtn');
  const resetDefaultsBtn = document.getElementById('resetDefaultsBtn');
  const saveToast = document.getElementById('saveToast');

  let currentSettings = await StorageManager.getSettings();
  let currentBlacklist = [...(currentSettings.blacklist || [])];

  // Load values into form
  function populateForm(settings) {
    optEnabled.checked = settings.enabled;
    optCustomClientId.value = settings.customClientId || '';
    optPrivacyMode.checked = settings.privacyMode;
    optIncognito.checked = settings.incognitoDisabled;
    optElapsedTime.checked = settings.showElapsedTime;
    optButtons.checked = settings.showButtons;
    optConnectionMode.value = settings.connectionMode || 'websocket';
    optWsPort.value = settings.wsPort || 3020;

    currentBlacklist = [...(settings.blacklist || [])];
    renderBlacklistTags();
  }

  function renderBlacklistTags() {
    while (blacklistTags.firstChild) {
      blacklistTags.removeChild(blacklistTags.firstChild);
    }

    currentBlacklist.forEach((item, index) => {
      const tag = document.createElement('div');
      tag.className = 'tag';

      const label = document.createElement('span');
      label.textContent = item;

      const removeBtn = document.createElement('span');
      removeBtn.className = 'tag-remove';
      removeBtn.textContent = '×';
      removeBtn.setAttribute('data-index', String(index));

      removeBtn.addEventListener('click', () => {
        currentBlacklist.splice(index, 1);
        renderBlacklistTags();
      });

      tag.appendChild(label);
      tag.appendChild(removeBtn);
      blacklistTags.appendChild(tag);
    });
  }

  // Add Blacklist Item
  function addBlacklistDomain() {
    const val = newBlacklistInput.value.trim().toLowerCase();
    if (val && !currentBlacklist.includes(val)) {
      currentBlacklist.push(val);
      renderBlacklistTags();
      newBlacklistInput.value = '';
    }
  }

  addBlacklistBtn.addEventListener('click', addBlacklistDomain);
  newBlacklistInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addBlacklistDomain();
    }
  });

  // Save Settings
  saveSettingsBtn.addEventListener('click', async () => {
    const updated = {
      enabled: optEnabled.checked,
      customClientId: optCustomClientId.value.trim(),
      privacyMode: optPrivacyMode.checked,
      incognitoDisabled: optIncognito.checked,
      showElapsedTime: optElapsedTime.checked,
      showButtons: optButtons.checked,
      connectionMode: optConnectionMode.value,
      wsPort: parseInt(optWsPort.value, 10) || 3020,
      blacklist: currentBlacklist
    };

    await StorageManager.saveSettings(updated);
    await browserAPI.runtime.sendMessage({ type: 'SETTINGS_CHANGED' });

    // Show toast
    saveToast.classList.remove('hidden');
    setTimeout(() => {
      saveToast.classList.add('hidden');
    }, 2500);
  });

  // Reset to Defaults
  resetDefaultsBtn.addEventListener('click', async () => {
    if (confirm('Are you sure you want to reset all settings to defaults?')) {
      populateForm(RPC_CONSTANTS.DEFAULT_SETTINGS);
    }
  });

  // Initial populate
  populateForm(currentSettings);
});
