/**
 * Content Script - Runs in active web pages to monitor activity and media state
 * Supports SPAs, async DOM hydration, and media state tracking
 */
(function () {
  const browserAPI = window.browserAPI || (typeof chrome !== 'undefined' ? chrome : null);

  let lastSentState = null;
  let observer = null;
  let debounceTimeout = null;

  function getCurrentActivity(settings = {}) {
    if (typeof ParserManager === 'undefined') {
      const hostname = window.location.hostname.replace(/^www\./, '');
      const title = document.title || hostname;
      return {
        details: title.length > 120 ? title.substring(0, 117) + '...' : title,
        state: `Browsing on ${hostname}`,
        largeImageKey: 'https://yumezone.live/logo-icon.png',
        largeImageText: hostname,
        smallImageKey: 'https://yumezone.live/logo-icon.png',
        smallImageText: 'Browsing'
      };
    }
    return ParserManager.parse(document, window.location.href, settings);
  }

  function notifyBackground(settings = {}) {
    const activity = getCurrentActivity(settings);
    if (!activity) return;

    const activityStr = JSON.stringify(activity);
    if (activityStr === lastSentState) return;
    lastSentState = activityStr;

    if (browserAPI && browserAPI.runtime && browserAPI.runtime.sendMessage) {
      try {
        browserAPI.runtime.sendMessage({
          type: 'ACTIVITY_UPDATED',
          url: window.location.href,
          title: document.title,
          activity: activity
        });
      } catch (e) {}
    }
  }

  function debouncedNotify(settings = {}) {
    if (debounceTimeout) clearTimeout(debounceTimeout);
    debounceTimeout = setTimeout(() => {
      debounceTimeout = null;
      notifyBackground(settings);
    }, 350);
  }

  // Listen for media events (play, pause, ended)
  function attachMediaListeners() {
    const mediaElements = document.querySelectorAll('video, audio');
    mediaElements.forEach((el) => {
      if (el._hasRpcListener) return;
      el._hasRpcListener = true;

      el.addEventListener('play', () => debouncedNotify(), { passive: true });
      el.addEventListener('pause', () => debouncedNotify(), { passive: true });
      el.addEventListener('ended', () => debouncedNotify(), { passive: true });
    });
  }

  // Monitor DOM mutations for single-page applications (SPAs like SvelteKit, React, YouTube)
  function setupObservers() {
    let lastUrl = window.location.href;
    let lastTitle = document.title;

    observer = new MutationObserver(() => {
      attachMediaListeners();

      if (window.location.href !== lastUrl || document.title !== lastTitle) {
        lastUrl = window.location.href;
        lastTitle = document.title;
        debouncedNotify();
        // Schedule delayed re-check for async hydrated images/posters
        setTimeout(() => debouncedNotify(), 800);
        setTimeout(() => debouncedNotify(), 2000);
      }
    });

    if (document.documentElement) {
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: false,
        characterData: false
      });
    }
  }

  // Message listener from background script
  if (browserAPI && browserAPI.runtime && browserAPI.runtime.onMessage) {
    browserAPI.runtime.onMessage.addListener((message, sender, sendResponse) => {
      if (message && message.type === 'GET_ACTIVITY') {
        const activity = getCurrentActivity(message.settings || {});
        sendResponse({ activity });
        return true;
      }
    });
  }

  // Clean up on page unload
  window.addEventListener('beforeunload', () => {
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (debounceTimeout) {
      clearTimeout(debounceTimeout);
      debounceTimeout = null;
    }
  }, { passive: true });

  // Initial notify & SPA delayed checks
  attachMediaListeners();
  setupObservers();
  notifyBackground();
  setTimeout(() => notifyBackground(), 600);
  setTimeout(() => notifyBackground(), 1500);
})();
