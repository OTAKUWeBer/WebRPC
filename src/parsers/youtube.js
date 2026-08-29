/**
 * YouTube Rich Presence Parser
 */
(function (global) {
  const YouTubeParser = {
    id: 'youtube',
    matches: (url) => {
      return /(youtube\.com|youtu\.be)/i.test(url);
    },

    parse: (document, url) => {
      const isWatch = url.includes('/watch') || url.includes('/shorts/') || url.includes('/live/');
      const hasQS = document && typeof document.querySelector === 'function';
      const video = hasQS ? document.querySelector('video') : null;

      let videoId = '';
      try {
        const urlObj = new URL(url);
        if (urlObj.pathname.startsWith('/shorts/')) {
          videoId = urlObj.pathname.split('/shorts/')[1]?.split('?')[0] || '';
        } else {
          videoId = urlObj.searchParams.get('v') || '';
        }
      } catch (e) {}

      const thumbnail = videoId
        ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
        : 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/youtube.png';

      // Title extraction
      let title = '';
      const titleEl = hasQS ? document.querySelector('h1.ytd-watch-metadata yt-formatted-string, #title h1 yt-formatted-string, h1.title') : null;
      if (titleEl && titleEl.textContent) {
        title = titleEl.textContent.trim();
      } else {
        title = (document.title || '').replace(/ - YouTube$/, '').trim();
      }

      // Channel extraction
      let channel = '';
      const channelEl = hasQS ? document.querySelector('#channel-name a, #owner-name a, ytd-channel-name a, #upload-info yt-formatted-string') : null;
      if (channelEl && channelEl.textContent) {
        channel = channelEl.textContent.trim();
      }

      if (!isWatch && !video && !title) {
        return {
          details: 'Browsing YouTube',
          state: 'Looking for videos',
          largeImageKey: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/youtube.png',
          largeImageText: 'YouTube.com',
          smallImageKey: 'https://cdn-icons-png.flaticon.com/512/0/375.png',
          smallImageText: 'Browsing',
          buttons: [
            { label: 'Open YouTube', url: 'https://www.youtube.com' }
          ]
        };
      }

      // Playback State
      let isPlaying = false;
      let timestamps = {};

      if (video) {
        isPlaying = !video.paused && !video.ended && video.readyState > 2;

        if (isPlaying && video.duration && !isNaN(video.duration) && isFinite(video.duration)) {
          const now = Date.now();
          const startTimestamp = Math.floor((now - video.currentTime * 1000) / 1000);
          const endTimestamp = Math.floor((now + (video.duration - video.currentTime) * 1000) / 1000);

          timestamps = {
            start: startTimestamp,
            end: endTimestamp
          };
        } else if (isPlaying) {
          timestamps = {
            start: Math.floor(Date.now() / 1000)
          };
        }
      }

      const cleanWatchUrl = videoId ? `https://www.youtube.com/watch?v=${videoId}` : url;

      return {
        details: title ? (title.length > 120 ? title.substring(0, 117) + '...' : title) : 'Watching on YouTube',
        state: channel ? `by ${channel}` : (isPlaying ? 'Playing on YouTube' : 'Paused'),
        largeImageKey: thumbnail,
        largeImageText: title ? title.substring(0, 120) : 'YouTube Video',
        smallImageKey: 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/youtube.png',
        smallImageText: isPlaying ? 'Playing on YouTube' : 'Paused',
        timestamps: isPlaying ? timestamps : undefined,
        buttons: [
          { label: 'Watch Video', url: cleanWatchUrl },
          { label: 'YouTube', url: 'https://www.youtube.com' }
        ]
      };
    }
  };

  global.YouTubeParser = YouTubeParser;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = YouTubeParser;
  }
})(typeof self !== 'undefined' ? self : this);
