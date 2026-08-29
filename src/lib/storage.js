/**
 * Storage Helper for Extension Settings & State
 */
(function (global) {
  const polyfill = global.browserAPI || (typeof require !== 'undefined' ? require('./browser-polyfill') : {});
  const constants = global.RPC_CONSTANTS || (typeof require !== 'undefined' ? require('./rpc-constants') : {});

  class StorageManager {
    static async getSettings() {
      try {
        const data = await polyfill.storage.local.get('settings');
        const settings = Object.assign({}, constants.DEFAULT_SETTINGS, data.settings || {});
        return settings;
      } catch (err) {
        console.error('[Storage] Error loading settings:', err);
        return Object.assign({}, constants.DEFAULT_SETTINGS);
      }
    }

    static async saveSettings(newSettings) {
      try {
        const current = await this.getSettings();
        const updated = Object.assign({}, current, newSettings);
        await polyfill.storage.local.set({ settings: updated });
        return updated;
      } catch (err) {
        console.error('[Storage] Error saving settings:', err);
        throw err;
      }
    }

    static async getPresenceState() {
      try {
        const data = await polyfill.storage.local.get('presenceState');
        return data.presenceState || null;
      } catch (err) {
        return null;
      }
    }

    static async setPresenceState(state) {
      try {
        await polyfill.storage.local.set({ presenceState: state });
      } catch (err) {
        console.error('[Storage] Error saving presenceState:', err);
      }
    }

    static async isDomainBlocked(urlStr, settings) {
      if (!urlStr) return true;
      try {
        const url = new URL(urlStr);
        const hostname = url.hostname.toLowerCase();

        // Check whitelist mode
        if (settings.whitelistOnly) {
          if (!settings.whitelist || settings.whitelist.length === 0) return true;
          return !settings.whitelist.some(item => hostname.includes(item.toLowerCase()));
        }

        // Check blacklist
        if (settings.blacklist && settings.blacklist.length > 0) {
          return settings.blacklist.some(item => hostname.includes(item.toLowerCase()));
        }

        return false;
      } catch (e) {
        return false;
      }
    }
  }

  global.StorageManager = StorageManager;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = StorageManager;
  }
})(typeof self !== 'undefined' ? self : this);
