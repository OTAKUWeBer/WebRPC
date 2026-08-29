/**
 * Yumezone (yumezone.live) Rich Presence Parser
 */
(function (global) {
  const YumezoneParser = {
    id: 'yumezone',
    matches: (url) => {
      return /(yumezone\.live|yumezone\.(net|org|to|me))/i.test(url);
    },

    parse: (document, url) => {
      const urlObj = new URL(url);
      const isWatch = urlObj.pathname.startsWith('/watch');
      const isAnime = urlObj.pathname.startsWith('/anime');
      const isManga = urlObj.pathname.startsWith('/manga');
      const hasQS = document && typeof document.querySelector === 'function';

      const yumeLogo = 'https://yumezone.live/logo-icon.png';

      // Comprehensive poster image extractor
      function getPosterImage() {
        if (!hasQS) return yumeLogo;

        // 1. Check meta tags (excluding generic fallback)
        const ogImg = document.querySelector('meta[property="og:image"], meta[name="twitter:image"]');
        if (ogImg && ogImg.content && ogImg.content.startsWith('http') && !ogImg.content.includes('og-home.png')) {
          return ogImg.content;
        }

        // 2. Check anime/manga image CDNs (AniList, Kitsu, TMDB, MAL, MangaDex, Cloudinary)
        const cdnImg = document.querySelector('img[src*="anilist.co"], img[src*="kitsu"], img[src*="myanimelist.net"], img[src*="image.tmdb.org"], img[src*="mangadex.org"], img[src*="cloudinary.com"], img[src*="supabase.co"]');
        if (cdnImg && cdnImg.src && cdnImg.src.startsWith('http')) {
          return cdnImg.src;
        }

        // 3. Check hero section or poster elements
        const posterEl = document.querySelector('.poster img, .poster-image img, img[alt*="poster" i], img[alt*="cover" i], div[class*="poster"] img, div[class*="cover"] img, main img');
        if (posterEl && posterEl.src && posterEl.src.startsWith('http')) {
          return posterEl.src;
        }

        return yumeLogo;
      }

      // 1. WATCH EPISODE PAGE (/watch/[id]/[episode])
      if (isWatch) {
        let animeTitle = '';
        let epTitle = '';
        let episodeNum = '';

        const titleEl = hasQS ? document.querySelector('h1, .anime-title, .film-title, header h1') : null;
        if (titleEl && titleEl.textContent) {
          animeTitle = titleEl.textContent.trim();
        }

        const pageTitle = (document && document.title) || '';
        const matchTitle = pageTitle.match(/^(.+?)\s+Episode\s+(\d+)\s*-\s*YumeZone/i);
        if (matchTitle) {
          if (!animeTitle) animeTitle = matchTitle[1].trim();
          episodeNum = `Episode ${matchTitle[2]}`;
        } else {
          const ogMatch = pageTitle.match(/Watch Episode (\d+)(?::\s*([^—|]+))?\s*[—|-]\s*([^|]+)/i);
          if (ogMatch) {
            episodeNum = `Episode ${ogMatch[1]}`;
            epTitle = ogMatch[2] ? ogMatch[2].trim() : '';
            if (!animeTitle) animeTitle = ogMatch[3].trim();
          }
        }

        if (!episodeNum) {
          const parts = urlObj.pathname.split('/').filter(Boolean);
          if (parts.length >= 3) {
            episodeNum = `Episode ${parts[2]}`;
          }
        }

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

        const posterUrl = getPosterImage();
        const displayState = episodeNum
          ? (epTitle ? `${episodeNum}: ${epTitle}` : (isPlaying ? `Watching ${episodeNum}` : `${episodeNum} (Paused)`))
          : (isPlaying ? 'Watching Anime' : 'Paused');

        return {
          details: animeTitle ? (animeTitle.length > 100 ? animeTitle.substring(0, 97) + '...' : animeTitle) : 'Watching on Yumezone',
          state: displayState,
          largeImageKey: posterUrl,
          largeImageText: animeTitle || 'Yumezone Anime',
          smallImageKey: yumeLogo,
          smallImageText: 'Streaming on Yumezone.live',
          timestamps: isPlaying ? timestamps : undefined,
          buttons: [
            { label: 'Watch on Yumezone', url: url },
            { label: 'Yumezone.live', url: 'https://yumezone.live' }
          ]
        };
      }

      // 2. ANIME DETAILS PAGE (/anime/[id])
      if (isAnime) {
        let rawTitle = (hasQS ? document.querySelector('h1, .anime-title, .entry-title')?.textContent?.trim() : '') ||
          ((document && document.title) || '').replace(/\s*\|\s*YumeZone.*$/i, '').replace(/\s*-\s*YumeZone.*$/i, '').trim();

        if (rawTitle.toLowerCase() === 'anime details' || rawTitle.toLowerCase() === 'episode details') {
          rawTitle = ((document && document.title) || '').replace(/\s*\|\s*YumeZone.*$/i, '').trim();
        }

        const posterUrl = getPosterImage();

        return {
          details: rawTitle || 'Anime Details',
          state: 'Viewing on Yumezone',
          largeImageKey: posterUrl,
          largeImageText: rawTitle || 'Yumezone Anime',
          smallImageKey: yumeLogo,
          smallImageText: 'Yumezone.live',
          buttons: [
            { label: 'View on Yumezone', url: url },
            { label: 'Yumezone Home', url: 'https://yumezone.live' }
          ]
        };
      }

      // 3. MANGA DETAILS / READER PAGE (/manga/[id])
      if (isManga) {
        let mangaTitle = (hasQS ? document.querySelector('h1, .manga-title')?.textContent?.trim() : '') ||
          ((document && document.title) || '').replace(/\s*\|\s*YumeZone.*$/i, '').replace(/\s*-\s*YumeZone.*$/i, '').trim();

        const posterUrl = getPosterImage();

        return {
          details: mangaTitle || 'Manga Details',
          state: 'Reading on Yumezone Manga',
          largeImageKey: posterUrl,
          largeImageText: mangaTitle || 'Yumezone Manga',
          smallImageKey: yumeLogo,
          smallImageText: 'Yumezone.live',
          buttons: [
            { label: 'Read on Yumezone', url: url },
            { label: 'Yumezone Manga', url: 'https://yumezone.live/manga' }
          ]
        };
      }

      // 4. HOMEPAGE / CATALOG BROWSER
      return {
        details: 'Browsing Yumezone',
        state: 'Discovering Anime & Manga',
        largeImageKey: yumeLogo,
        largeImageText: 'Yumezone.live',
        smallImageKey: yumeLogo,
        smallImageText: 'Online',
        buttons: [
          { label: 'Visit Yumezone', url: 'https://yumezone.live' },
          { label: 'Browse Anime', url: 'https://yumezone.live/anime' }
        ]
      };
    }
  };

  global.YumezoneParser = YumezoneParser;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = YumezoneParser;
  }
})(typeof self !== 'undefined' ? self : this);
