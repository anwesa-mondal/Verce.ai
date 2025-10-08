// Configuration file for YouTube Video Analyzer Extension
const CONFIG = {
  // UI Settings
  ui: {
    floatingIcon: {
      size: 56,
      position: { top: '80px', right: '20px' },
      backgroundColor: 'linear-gradient(135deg, #4F46E5, #06B6D4)',
      zIndex: 2147483647
    },
    chatPanel: {
      width: '20vw',
      minWidth: '320px',
      maxWidth: '400px',
      height: '100vh',
      position: 'fixed',
      top: 0,
      right: 0,
      backgroundColor: '#ffffff',
      borderRadius: '16px 0 0 16px',
      boxShadow: '0 0 20px rgba(0,0,0,0.15)',
      zIndex: 2147483646
    },
    videoLayout: {
      adjustedWidth: '80vw',
      transition: 'width 0.3s ease'
    },
    theme: {
      light: {
        background: '#ffffff',
        text: '#1f2937',
        border: '#e5e7eb',
        accent: '#4F46E5'
      },
      dark: {
        background: '#1f2937',
        text: '#ffffff',
        border: '#374151',
        accent: '#06B6D4'
      }
    }
  },

  // Video Analysis Settings  
  videoAnalysis: {
    enableChapterDetection: true,
    enableDescriptionAnalysis: true,
    enableCommentAnalysis: false,
    maxChapters: 10,
    chapterRegex: /(\d{1,2}:\d{2}(?::\d{2})?)\s*[^\n\r]*([^\n\r]+)/g,
    educationalKeywords: [
      'tutorial', 'learn', 'course', 'lesson', 'lecture', 'explain', 'guide',
      'mathematics', 'math', 'science', 'programming', 'code', 'algorithm',
      'introduction', 'beginner', 'advanced', 'step by step', 'how to'
    ]
  },

  // Animation Settings
  animations: {
    panelSlideSpeed: 300,
    iconHoverScale: 1.1,
    messageAnimation: 'fadeInUp 0.4s ease',
    typingIndicatorSpeed: 1400
  },

  // Storage Keys
  storage: {
    chatHistory: 'yt-analyzer-chat-history',
    userPreferences: 'yt-analyzer-preferences',
    videoData: 'yt-analyzer-video-data'
  },

  // API Settings - Groq Configuration
  api: {
    groq: {
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      apiKey: (typeof window !== 'undefined' && window.ENV) ? window.ENV.GROQ_API_KEY : '', // Loaded from env.js
      model: 'openai/gpt-oss-120b', // or 'llama-3.1-8b-instant' for faster responses
      maxTokens: 8192,
      temperature: 0.7
    },
    // Fallback/Alternative API options
    openai: {
      endpoint: 'https://api.openai.com/v1/chat/completions',
      apiKey: (typeof window !== 'undefined' && window.ENV) ? window.ENV.OPENAI_API_KEY : '', // Loaded from env.js
      model: 'gpt-3.5-turbo',
      maxTokens: 1000,
      temperature: 0.7
    }
  },

  // Selectors for YouTube elements (updated for 2024/2025)
  selectors: {
    video: 'video',
    videoContainer: '#movie_player',
    videoTitle: [
      'h1.ytd-watch-metadata yt-formatted-string',
      'ytd-watch-metadata h1.ytd-watch-metadata yt-formatted-string',
      'h1.style-scope.ytd-watch-metadata',
      '.ytd-watch-metadata h1'
    ],
    videoDescription: [
      'ytd-expandable-video-description-body-renderer yt-attributed-string span',
      '#description-inline-expander yt-attributed-string span',
      'ytd-text-inline-expander #plain-snippet-text',
      '#description yt-attributed-string span',
      '.ytd-expandable-video-description-body-renderer span'
    ],
    channelName: [
      'ytd-video-owner-renderer ytd-channel-name a',
      'ytd-video-owner-renderer #channel-name a',
      '#owner #channel-name a',
      '.ytd-video-owner-renderer .ytd-channel-name a'
    ],
    videoDuration: [
      '.ytp-time-duration',
      'span.ytp-time-duration'
    ],
    viewCount: [
      'ytd-video-view-count-renderer .view-count',
      '.ytd-video-view-count-renderer',
      'ytd-video-view-count-renderer span',
      '#info-container #count',
      'ytd-video-primary-info-renderer #count',
      '[class*="view-count"]'
    ],
    // Additional useful selectors
    publishDate: [
      'ytd-video-primary-info-renderer #info-strings yt-formatted-string',
      '#info-strings yt-formatted-string',
      'ytd-video-primary-info-renderer #info-strings'
    ],
    likeCount: [
      'ytd-segmented-like-dislike-button-renderer button[aria-label*="like"] span',
      'ytd-toggle-button-renderer[target-id="watch-like"] span',
      'button[aria-label*="like"] span',
      '#top-level-buttons-computed button span',
      'ytd-menu-renderer button[aria-label*="like"] span'
    ],
    subscriberCount: [
      '.ytd-video-owner-renderer #owner-sub-count',
      'ytd-video-owner-renderer #owner-sub-count yt-formatted-string',
      '#owner-sub-count yt-formatted-string',
      '#subscriber-count'
    ],
    videoCategory: [
      'meta[property="og:video:tag"]',
      'meta[name="keywords"]',
      'ytd-badge-supported-renderer',
      '[data-target-id*="category"]',
      'ytd-metadata-row-renderer'
    ],
    videoTags: [
      'meta[property="og:video:tag"]',
      'meta[name="keywords"]'
    ],
    playbackRate: '.ytp-playback-rate-button-text',
    videoQuality: '.ytp-settings-button .ytp-menuitem[aria-checked="true"]',
    comments: [
      'ytd-comment-thread-renderer #content-text',
      '#comment #content-text'
    ],
    captions: [
      '.ytp-caption-window-container .captions-text',
      '.ytp-caption-segment'
    ],
    videoLanguage: [
      'html[lang]',
      'meta[property="og:locale"]',
      '[lang]',
      'ytd-app[lang]'
    ],
    channelAvatar: [
      'ytd-video-owner-renderer img',
      '#avatar img'
    ],
    channelUrl: [
      'ytd-video-owner-renderer ytd-channel-name a',
      'ytd-video-owner-renderer #channel-name a',
      '#owner ytd-channel-name a',
      'a[href*="/channel/"]',
      'a[href*="/@"]'
    ],
    recommendedVideos: [
      'ytd-compact-video-renderer h3 a'
    ],
    videoId: 'meta[itemprop="videoId"]',
    uploadDate: 'meta[itemprop="uploadDate"]',
    genre: 'meta[itemprop="genre"]'
  },

  // Feature flags
  features: {
    persistAcrossNavigation: true,
    autoAnalyzeOnLoad: true,
    smartSuggestions: true,
    darkModeSupport: true,
    keyboardShortcuts: true
  },

  // Keyboard shortcuts
  shortcuts: {
    togglePanel: 'Ctrl+Shift+A',
    focusInput: 'Ctrl+Shift+F',
    clearChat: 'Ctrl+Shift+C'
  },

  // Debug settings
  debug: {
    enabled: true,
    logLevel: 'info', // 'debug', 'info', 'warn', 'error'
    logPrefix: '🎥 YT-Analyzer:'
  }
};

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CONFIG;
} else if (typeof window !== 'undefined') {
  window.YT_ANALYZER_CONFIG = CONFIG;
}