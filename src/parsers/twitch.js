/**
 * Twitch Rich Presence Parser
 */
(function (global) {
  const TwitchParser = {
    id: 'twitch',
    matches: (url) => {
      return /twitch\.tv/i.test(url);
    },

    parse: (document, url) => {
      const pathname = new URL(url).pathname.split('/').filter(Boolean);
      const isChannel = pathname.length > 0 && !['directory', 'p', 'downloads', 'wallet', 'settings'].includes(pathname[0]);
      const twitchLogo = 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/twitch.png';

      if (!isChannel) {
        return {
          details: 'Browsing Twitch',
          state: 'Looking for a stream',
          largeImageKey: twitchLogo,
          largeImageText: 'Twitch',
          smallImageKey: twitchLogo,
          smallImageText: 'Browsing Streams'
        };
      }

      const streamer = pathname[0];
      let streamTitle = '';
      const titleEl = document.querySelector('h2[data-a-target="stream-title"], [data-a-target="stream-title"]');
      if (titleEl && titleEl.textContent) {
        streamTitle = titleEl.textContent.trim();
      }

      let category = '';
      const catEl = document.querySelector('a[data-a-target="stream-game-link"]');
      if (catEl && catEl.textContent) {
        category = catEl.textContent.trim();
      }

      // Try avatar of streamer
      const avatarEl = document.querySelector('.channel-root .tw-avatar img, [data-a-target="user-avatar"] img');
      const avatarUrl = avatarEl ? (avatarEl.src || twitchLogo) : twitchLogo;

      return {
        details: streamTitle ? (streamTitle.length > 120 ? streamTitle.substring(0, 117) + '...' : streamTitle) : `Watching ${streamer}`,
        state: category ? `Playing ${category}` : `Watching ${streamer}`,
        largeImageKey: avatarUrl,
        largeImageText: streamer ? `${streamer} on Twitch` : 'Twitch',
        smallImageKey: twitchLogo,
        smallImageText: 'Live on Twitch',
        buttons: [
          { label: 'Watch Stream', url: `https://twitch.tv/${streamer}` }
        ]
      };
    }
  };

  global.TwitchParser = TwitchParser;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = TwitchParser;
  }
})(typeof self !== 'undefined' ? self : this);
