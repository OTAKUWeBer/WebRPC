/**
 * Spotify Web Player Rich Presence Parser
 */
(function (global) {
  const SpotifyParser = {
    id: 'spotify',
    matches: (url) => {
      return /open\.spotify\.com/i.test(url);
    },

    parse: (document, url) => {
      const trackTitleEl = document.querySelector('[data-testid="now-playing-widget"] [data-testid="context-item-link"], [data-testid="track-info-name"] a');
      const artistEl = document.querySelector('[data-testid="now-playing-widget"] [data-testid="context-item-info-artist"], [data-testid="track-info-artists"] a');
      const albumCoverEl = document.querySelector('[data-testid="now-playing-widget"] img[data-testid="cover-art-image"], [data-testid="track-info-art"] img');

      const isPlaying = !!document.querySelector('button[data-testid="control-button-playpause"][aria-label="Pause"]');
      const spotifyLogo = 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/spotify.png';
      const albumUrl = albumCoverEl ? (albumCoverEl.src || spotifyLogo) : spotifyLogo;

      if (trackTitleEl && trackTitleEl.textContent) {
        const title = trackTitleEl.textContent.trim();
        const artist = artistEl ? artistEl.textContent.trim() : 'Unknown Artist';

        return {
          details: title,
          state: `by ${artist}`,
          largeImageKey: albumUrl,
          largeImageText: title,
          smallImageKey: spotifyLogo,
          smallImageText: isPlaying ? 'Listening on Spotify' : 'Paused',
          buttons: [
            { label: 'Listen on Spotify', url: url }
          ]
        };
      }

      return {
        details: 'Spotify Web Player',
        state: 'Browsing music & playlists',
        largeImageKey: spotifyLogo,
        largeImageText: 'Spotify',
        smallImageKey: spotifyLogo,
        smallImageText: 'Spotify'
      };
    }
  };

  global.SpotifyParser = SpotifyParser;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = SpotifyParser;
  }
})(typeof self !== 'undefined' ? self : this);
