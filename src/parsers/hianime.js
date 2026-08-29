/**
 * HiAnime Rich Presence Parser
 */
(function (global) {
  const HiAnimeParser = {
    id: 'hianime',
    matches: (url) => {
      return /(hianime\.to|aniwatch\.to|zoro\.to)/i.test(url);
    },

    parse: (document, url) => {
      const isWatch = url.includes('/watch/');
      const hasQS = document && typeof document.querySelector === 'function';
      const logo = 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/crunchyroll.png';

      // Anime title extraction
      let animeTitle = '';
      const titleEl = hasQS ? document.querySelector('.film-name a, .heading-name, h2.film-name, .anisc-detail .film-name') : null;
      if (titleEl && titleEl.textContent) {
        animeTitle = titleEl.textContent.trim();
      } else {
        animeTitle = ((document && document.title) || '').replace(/ - Watch on HiAnime.*$/i, '').trim();
      }

      // Episode number extraction
      let episode = '';
      const epActive = hasQS ? document.querySelector('.ssl-item.ep-item.active, .ep-item.active') : null;
      if (epActive) {
        episode = epActive.getAttribute('data-number') ? `Episode ${epActive.getAttribute('data-number')}` : epActive.textContent.trim();
      } else {
        const match = url.match(/[?&]ep=(\d+)/i);
        if (match) {
          episode = `Episode ${match[1]}`;
        }
      }

      // Video media element for playback state
      const vidEl = hasQS ? document.querySelector('video') : null;
      let isPlaying = false;
      let timestamps = {};

      if (vidEl) {
        isPlaying = !vidEl.paused && !vidEl.ended && vidEl.readyState > 2;
        if (isPlaying && vidEl.duration && !isNaN(vidEl.duration) && isFinite(vidEl.duration)) {
          const now = Date.now();
          timestamps = {
            start: Math.floor((now - vidEl.currentTime * 1000) / 1000),
            end: Math.floor((now + (vidEl.duration - vidEl.currentTime) * 1000) / 1000)
          };
        } else if (isPlaying) {
          timestamps = { start: Math.floor(Date.now() / 1000) };
        }
      }

      const posterEl = hasQS ? document.querySelector('.film-poster img, .anisc-poster img') : null;
      const posterUrl = posterEl ? (posterEl.src || logo) : logo;

      if (isWatch && animeTitle) {
        return {
          details: animeTitle.length > 100 ? animeTitle.substring(0, 97) + '...' : animeTitle,
          state: episode ? (isPlaying ? `Watching ${episode}` : `${episode} (Paused)`) : (isPlaying ? 'Watching Anime' : 'Paused'),
          largeImageKey: posterUrl,
          largeImageText: 'HiAnime',
          smallImageKey: logo,
          smallImageText: isPlaying ? 'Streaming' : 'Paused',
          timestamps: isPlaying ? timestamps : undefined,
          buttons: [
            { label: 'Watch on HiAnime', url: url }
          ]
        };
      }

      return {
        details: 'Browsing Anime',
        state: animeTitle || 'Exploring HiAnime catalog',
        largeImageKey: logo,
        largeImageText: 'HiAnime',
        smallImageKey: logo,
        smallImageText: 'Browsing',
        buttons: [
          { label: 'Explore HiAnime', url: 'https://hianime.to' }
        ]
      };
    }
  };

  global.HiAnimeParser = HiAnimeParser;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = HiAnimeParser;
  }
})(typeof self !== 'undefined' ? self : this);
