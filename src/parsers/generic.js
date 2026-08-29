/**
 * Generic Fallback Website Parser
 * Uses high-res domain favicons and provides direct action buttons
 */
(function (global) {
  const GenericParser = {
    id: 'generic',
    matches: () => true,

    parse: (document, url, settings = {}) => {
      let hostname = '';
      try {
        const u = new URL(url);
        hostname = u.hostname.replace(/^www\./, '');
      } catch (e) {
        hostname = 'the Web';
      }

      const favicon = hostname && hostname !== 'the Web'
        ? `https://www.google.com/s2/favicons?domain=${hostname}&sz=128`
        : 'https://cdn-icons-png.flaticon.com/512/5726/5726678.png';

      if (settings.privacyMode) {
        return {
          details: `Browsing ${hostname}`,
          state: 'Surfing the web',
          largeImageKey: favicon,
          largeImageText: hostname,
          smallImageKey: favicon,
          smallImageText: 'Online',
          buttons: settings.showButtons !== false ? [
            { label: `Visit ${hostname.substring(0, 20)}`, url: url.startsWith('http') ? url : `https://${hostname}` }
          ] : undefined
        };
      }

      let title = ((document && document.title) || hostname).trim();
      title = title.replace(/\s*([-\|–—]\s*[^-\|–—]+)$/, '').trim() || title;

      const hasQS = document && typeof document.querySelector === 'function';
      const media = hasQS ? document.querySelector('video, audio') : null;
      let isPlaying = false;
      if (media && !media.paused && !media.ended && media.currentTime > 0) {
        isPlaying = true;
      }

      const cleanUrl = url.startsWith('http') ? url : `https://${hostname}`;

      return {
        details: title.length > 120 ? title.substring(0, 117) + '...' : title,
        state: isPlaying ? `Playing media on ${hostname}` : `Reading on ${hostname}`,
        largeImageKey: favicon,
        largeImageText: hostname,
        smallImageKey: favicon,
        smallImageText: isPlaying ? 'Playing' : 'Browsing',
        buttons: settings.showButtons !== false ? [
          { label: `Visit ${hostname.substring(0, 20)}`, url: cleanUrl },
          { label: 'Open in Browser', url: cleanUrl }
        ] : undefined
      };
    }
  };

  global.GenericParser = GenericParser;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = GenericParser;
  }
})(typeof self !== 'undefined' ? self : this);
