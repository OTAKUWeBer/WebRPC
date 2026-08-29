/**
 * GitHub Rich Presence Parser
 */
(function (global) {
  const GitHubParser = {
    id: 'github',
    matches: (url) => {
      return /github\.com/i.test(url);
    },

    parse: (document, url) => {
      const urlObj = new URL(url);
      const parts = urlObj.pathname.split('/').filter(Boolean);
      const ghLogo = 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/github.png';
      const hasQS = document && typeof document.querySelector === 'function';

      // Homepage or Explore
      if (parts.length === 0) {
        return {
          details: 'GitHub Dashboard',
          state: 'Browsing Feed & Stars',
          largeImageKey: ghLogo,
          largeImageText: 'GitHub',
          smallImageKey: ghLogo,
          smallImageText: 'Home'
        };
      }

      // User / Org Profile
      if (parts.length === 1) {
        const username = parts[0];
        return {
          details: `Viewing profile: ${username}`,
          state: 'Exploring developer portfolio',
          largeImageKey: `https://github.com/${username}.png`,
          largeImageText: `${username} on GitHub`,
          smallImageKey: ghLogo,
          smallImageText: username,
          buttons: [
            { label: 'View Profile', url: `https://github.com/${username}` }
          ]
        };
      }

      const owner = parts[0];
      const repo = parts[1];
      const repoFullName = `${owner}/${repo}`;

      let details = repoFullName;
      let state = 'Viewing repository';

      if (parts.length >= 3) {
        const section = parts[2];
        if (section === 'pulls' || section === 'pull') {
          if (parts[3]) {
            const prTitle = (hasQS ? document.querySelector('.js-issue-title, [data-component="PH_Title"]')?.textContent?.trim() : '') || `PR #${parts[3]}`;
            details = `${repoFullName} - PR #${parts[3]}`;
            state = prTitle.length > 50 ? prTitle.substring(0, 47) + '...' : prTitle;
          } else {
            state = 'Browsing Pull Requests';
          }
        } else if (section === 'issues' || section === 'issue') {
          if (parts[3]) {
            const issueTitle = (hasQS ? document.querySelector('.js-issue-title, [data-component="PH_Title"]')?.textContent?.trim() : '') || `Issue #${parts[3]}`;
            details = `${repoFullName} - Issue #${parts[3]}`;
            state = issueTitle.length > 50 ? issueTitle.substring(0, 47) + '...' : issueTitle;
          } else {
            state = 'Browsing Issues';
          }
        } else if (section === 'tree' || section === 'blob') {
          const filePath = parts.slice(4).join('/');
          const branch = parts[3] || 'main';
          if (filePath) {
            state = `Viewing ${filePath.split('/').pop()} (${branch})`;
          } else {
            state = `Branch: ${branch}`;
          }
        } else if (section === 'commits' || section === 'commit') {
          state = 'Viewing Commits / History';
        } else if (section === 'actions') {
          state = 'Viewing GitHub Actions / CI';
        } else if (section === 'releases') {
          state = 'Browsing Releases';
        }
      }

      return {
        details: details,
        state: state,
        largeImageKey: `https://github.com/${owner}.png`,
        largeImageText: repoFullName,
        smallImageKey: ghLogo,
        smallImageText: 'GitHub',
        buttons: [
          { label: 'View Repository', url: `https://github.com/${repoFullName}` }
        ]
      };
    }
  };

  global.GitHubParser = GitHubParser;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = GitHubParser;
  }
})(typeof self !== 'undefined' ? self : this);
