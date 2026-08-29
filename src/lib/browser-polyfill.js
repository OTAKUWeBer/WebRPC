/**
 * Browser API Compatibility Layer
 * Normalizes differences between Chrome Manifest V3 (chrome.*) and Firefox WebExtensions (browser.*)
 */
(function (global) {
  const isFirefox = typeof browser !== 'undefined' && typeof browser.runtime !== 'undefined';
  const api = isFirefox ? browser : (typeof chrome !== 'undefined' ? chrome : {});

  const crossBrowser = {
    isFirefox: isFirefox,
    isChrome: !isFirefox,

    // Runtime API
    runtime: {
      getURL: (path) => (api.runtime && api.runtime.getURL ? api.runtime.getURL(path) : path),
      sendMessage: (message) => {
        return new Promise((resolve, reject) => {
          if (!api.runtime || !api.runtime.sendMessage) {
            return resolve(null);
          }
          try {
            api.runtime.sendMessage(message, (response) => {
              const err = api.runtime.lastError;
              if (err) {
                // Return gracefully instead of rejecting unhandled error
                resolve({ error: err.message });
              } else {
                resolve(response);
              }
            });
          } catch (e) {
            resolve({ error: e.message });
          }
        });
      },
      onMessage: api.runtime ? api.runtime.onMessage : null,
      connectNative: api.runtime && api.runtime.connectNative ? api.runtime.connectNative.bind(api.runtime) : null,
      getManifest: () => (api.runtime && api.runtime.getManifest ? api.runtime.getManifest() : {})
    },

    // Tabs API
    tabs: {
      query: (queryInfo) => {
        return new Promise((resolve) => {
          if (!api.tabs || !api.tabs.query) return resolve([]);
          try {
            api.tabs.query(queryInfo, (tabs) => {
              if (api.runtime && api.runtime.lastError) return resolve([]);
              resolve(tabs || []);
            });
          } catch (e) {
            resolve([]);
          }
        });
      },
      get: (tabId) => {
        return new Promise((resolve) => {
          if (!api.tabs || !api.tabs.get) return resolve(null);
          try {
            api.tabs.get(tabId, (tab) => {
              if (api.runtime && api.runtime.lastError) return resolve(null);
              resolve(tab);
            });
          } catch (e) {
            resolve(null);
          }
        });
      },
      sendMessage: (tabId, message) => {
        return new Promise((resolve) => {
          if (!api.tabs || !api.tabs.sendMessage) return resolve(null);
          try {
            api.tabs.sendMessage(tabId, message, (response) => {
              if (api.runtime && api.runtime.lastError) return resolve(null);
              resolve(response);
            });
          } catch (e) {
            resolve(null);
          }
        });
      },
      onActivated: api.tabs ? api.tabs.onActivated : null,
      onUpdated: api.tabs ? api.tabs.onUpdated : null,
      onRemoved: api.tabs ? api.tabs.onRemoved : null
    },

    // Storage API (Promise wrapped)
    storage: {
      local: {
        get: (keys) => {
          return new Promise((resolve) => {
            if (!api.storage || !api.storage.local) return resolve({});
            try {
              api.storage.local.get(keys, (res) => {
                if (api.runtime && api.runtime.lastError) return resolve({});
                resolve(res || {});
              });
            } catch (e) {
              resolve({});
            }
          });
        },
        set: (items) => {
          return new Promise((resolve) => {
            if (!api.storage || !api.storage.local) return resolve();
            try {
              api.storage.local.set(items, () => {
                resolve();
              });
            } catch (e) {
              resolve();
            }
          });
        },
        remove: (keys) => {
          return new Promise((resolve) => {
            if (!api.storage || !api.storage.local) return resolve();
            try {
              api.storage.local.remove(keys, () => resolve());
            } catch (e) {
              resolve();
            }
          });
        },
        clear: () => {
          return new Promise((resolve) => {
            if (!api.storage || !api.storage.local) return resolve();
            try {
              api.storage.local.clear(() => resolve());
            } catch (e) {
              resolve();
            }
          });
        }
      }
    },

    // Windows API
    windows: {
      getCurrent: () => {
        return new Promise((resolve) => {
          if (!api.windows || !api.windows.getCurrent) return resolve(null);
          try {
            api.windows.getCurrent((win) => {
              if (api.runtime && api.runtime.lastError) return resolve(null);
              resolve(win);
            });
          } catch (e) {
            resolve(null);
          }
        });
      },
      onFocusChanged: api.windows ? api.windows.onFocusChanged : null
    }
  };

  // Export to global scope
  global.browserAPI = crossBrowser;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = crossBrowser;
  }
})(typeof self !== 'undefined' ? self : this);
