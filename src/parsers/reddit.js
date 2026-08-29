/**
 * Reddit Rich Presence Parser
 */
(function (global) {
  const RedditParser = {
    id: 'reddit',
    matches: (url) => {
      return /reddit\.com/i.test(url);
    },

    parse: (document, url) => {
      const urlObj = new URL(url);
      const parts = urlObj.pathname.split('/').filter(Boolean);
      const redditLogo = 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/reddit.png';

      let subreddit = '';
      let postTitle = '';

      if (parts[0] === 'r' && parts[1]) {
        subreddit = `r/${parts[1]}`;
        if (parts[2] === 'comments' && parts[4]) {
          postTitle = parts[4].replace(/_/g, ' ');
          const h1 = document.querySelector('h1');
          if (h1 && h1.textContent) {
            postTitle = h1.textContent.trim();
          }
        }
      }

      if (subreddit && postTitle) {
        return {
          details: postTitle.length > 60 ? postTitle.substring(0, 57) + '...' : postTitle,
          state: `Browsing in ${subreddit}`,
          largeImageKey: redditLogo,
          largeImageText: subreddit,
          smallImageKey: redditLogo,
          smallImageText: 'Reading thread',
          buttons: [
            { label: 'View Post', url: url }
          ]
        };
      } else if (subreddit) {
        return {
          details: `Exploring ${subreddit}`,
          state: 'Browsing community posts',
          largeImageKey: redditLogo,
          largeImageText: subreddit,
          smallImageKey: redditLogo,
          smallImageText: subreddit
        };
      }

      return {
        details: 'Browsing Reddit',
        state: 'Reading the front page',
        largeImageKey: redditLogo,
        largeImageText: 'Reddit',
        smallImageKey: redditLogo,
        smallImageText: 'Frontpage'
      };
    }
  };

  global.RedditParser = RedditParser;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = RedditParser;
  }
})(typeof self !== 'undefined' ? self : this);
