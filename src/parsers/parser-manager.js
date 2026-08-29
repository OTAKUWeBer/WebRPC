/**
 * Parser Manager - Registers and routes domain-specific parsers
 */
(function (global) {
  const parsers = [
    global.YouTubeParser,
    global.TwitchParser,
    global.GitHubParser,
    global.ChatGPTParser,
    global.HiAnimeParser,
    global.YumezoneParser,
    global.RedditParser,
    global.SpotifyParser,
    global.GenericParser
  ].filter(Boolean);

  class ParserManager {
    static register(parser) {
      parsers.unshift(parser); // Custom or newer parsers take priority
    }

    static getParser(url) {
      for (const parser of parsers) {
        if (parser && typeof parser.matches === 'function' && parser.matches(url)) {
          return parser;
        }
      }
      return global.GenericParser;
    }

    static normalizeDoc(doc) {
      if (doc && typeof doc.querySelector === 'function') {
        return doc;
      }
      return {
        title: (doc && doc.title) || '',
        querySelector: () => null,
        querySelectorAll: () => []
      };
    }

    static parse(document, url, settings = {}) {
      const safeDoc = this.normalizeDoc(document);
      const parser = this.getParser(url);
      try {
        const activity = parser.parse(safeDoc, url, settings);
        activity.presetId = parser.id;
        return activity;
      } catch (err) {
        console.error('[ParserManager] Error executing parser:', err);
        try {
          return global.GenericParser ? global.GenericParser.parse(safeDoc, url, settings) : null;
        } catch (e) {
          return null;
        }
      }
    }
  }

  global.ParserManager = ParserManager;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ParserManager;
  }
})(typeof self !== 'undefined' ? self : this);
