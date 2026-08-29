/**
 * ChatGPT / AI Assistant Rich Presence Parser
 */
(function (global) {
  const ChatGPTParser = {
    id: 'chatgpt',
    matches: (url) => {
      return /(chatgpt\.com|chat\.openai\.com|claude\.ai|perplexity\.ai)/i.test(url);
    },

    parse: (document, url) => {
      let aiName = 'ChatGPT';
      let logoUrl = 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/chatgpt.png';

      if (url.includes('claude.ai')) {
        aiName = 'Claude AI';
        logoUrl = 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/claude.png';
      }
      if (url.includes('perplexity.ai')) {
        aiName = 'Perplexity AI';
        logoUrl = 'https://cdn.jsdelivr.net/gh/walkxcode/dashboard-icons/png/perplexity.png';
      }

      let chatTitle = '';
      const titleEl = document.querySelector('title');
      if (titleEl && titleEl.textContent) {
        const raw = titleEl.textContent.trim();
        if (!raw.toLowerCase().includes('chatgpt') && !raw.toLowerCase().includes('claude')) {
          chatTitle = raw;
        }
      }

      return {
        details: `Prompting with ${aiName}`,
        state: chatTitle ? `Topic: ${chatTitle.length > 40 ? chatTitle.substring(0, 37) + '...' : chatTitle}` : 'Working on AI prompt',
        largeImageKey: logoUrl,
        largeImageText: aiName,
        smallImageKey: logoUrl,
        smallImageText: 'Generating Thoughts'
      };
    }
  };

  global.ChatGPTParser = ChatGPTParser;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ChatGPTParser;
  }
})(typeof self !== 'undefined' ? self : this);
