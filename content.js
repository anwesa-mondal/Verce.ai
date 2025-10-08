// YouTube Video Analyzer Content Script
class YouTubeVideoAnalyzer {
  constructor() {
    this.config = window.YT_ANALYZER_CONFIG;
    this.isYouTube = window.location.hostname.includes('youtube.com');
    this.floatingIcon = null;
    this.chatPanel = null;
    this.isPanelOpen = false;
    this.videoData = null;
    this.chatHistory = [];
    this.isAnalyzing = false;
    
    if (!this.isYouTube) return;
    
    this.log('🚀 YouTube Video Analyzer initializing...');
    this.init();
  }

  log(message, level = 'info') {
    if (!this.config.debug.enabled) return;
    const prefix = this.config.debug.logPrefix;
    
    // Ensure level is a valid console method
    const validLevels = ['log', 'info', 'warn', 'error', 'debug'];
    const consoleLevel = validLevels.includes(level) ? level : 'log';
    
    console[consoleLevel](`${prefix} ${message}`);
  }

  isWatchPage() {
    return window.location.pathname === '/watch' && window.location.search.includes('v=');
  }

  async init() {
    try {
      await this.waitForPageLoad();
      this.createFloatingIcon();
      this.setupEventListeners();
      this.loadChatHistory();
      
      if (this.config.features.autoAnalyzeOnLoad) {
        await this.analyzeCurrentVideo();
      }
      
      // Debug: Log current page info
      this.log(`📍 Current URL: ${window.location.href}`);
      this.log(`📺 Is YouTube watch page: ${this.isWatchPage()}`);
      
      this.log('✅ YouTube Video Analyzer initialized successfully');
    } catch (error) {
      this.log(`❌ Error initializing: ${error.message}`, 'error');
    }
  }

  async waitForPageLoad() {
    return new Promise((resolve) => {
      if (document.readyState === 'complete') {
        resolve();
      } else {
        window.addEventListener('load', resolve);
      }
    });
  }

  createFloatingIcon() {
    // Remove existing icon
    if (this.floatingIcon) {
      this.floatingIcon.remove();
    }

    this.floatingIcon = document.createElement('div');
    this.floatingIcon.id = 'yt-analyzer-icon';
    this.floatingIcon.innerHTML = `
      <div class="icon-inner">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
          <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
        </svg>
        <div class="pulse-ring"></div>
      </div>
    `;

    // Apply styles from config
    const iconConfig = this.config.ui.floatingIcon;
    this.floatingIcon.style.cssText = `
      position: fixed !important;
      top: ${iconConfig.position.top} !important;
      right: ${iconConfig.position.right} !important;
      width: ${iconConfig.size}px !important;
      height: ${iconConfig.size}px !important;
      background: ${iconConfig.backgroundColor} !important;
      border-radius: 50% !important;
      cursor: pointer !important;
      z-index: ${iconConfig.zIndex} !important;
      display: flex !important;
      align-items: center !important;
      justify-content: center !important;
      color: white !important;
      font-size: 20px !important;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15) !important;
      transition: all 0.3s ease !important;
      font-family: system-ui !important;
      user-select: none !important;
    `;

    this.floatingIcon.addEventListener('click', () => this.togglePanel());
    this.floatingIcon.addEventListener('mouseenter', () => {
      this.floatingIcon.style.transform = `scale(${this.config.animations.iconHoverScale})`;
    });
    this.floatingIcon.addEventListener('mouseleave', () => {
      this.floatingIcon.style.transform = 'scale(1)';
    });

    document.body.appendChild(this.floatingIcon);
    this.log('📍 Floating icon created');
  }

  createChatPanel() {
    if (this.chatPanel) return;

    this.chatPanel = document.createElement('div');
    this.chatPanel.id = 'yt-analyzer-panel';
    
    const panelConfig = this.config.ui.chatPanel;
    this.chatPanel.style.cssText = `
      position: ${panelConfig.position} !important;
      top: ${panelConfig.top} !important;
      right: ${panelConfig.right} !important;
      width: ${panelConfig.width} !important;
      min-width: ${panelConfig.minWidth} !important;
      max-width: 90vw !important;
      height: ${panelConfig.height} !important;
      background: rgba(17, 24, 39, 0.1) !important;
      border-radius: ${panelConfig.borderRadius} !important;
      box-shadow: ${panelConfig.boxShadow} !important;
      z-index: 2147483647 !important;
      display: none !important;
      flex-direction: column !important;
      font-family: system-ui, -apple-system, sans-serif !important;
      overflow: hidden !important;
      transform: translateX(100%) !important;
      transition: all ${this.config.animations.panelSlideSpeed}ms ease !important;
      border: 1px solid rgba(55, 65, 81, 0.3) !important;
      backdrop-filter: blur(20px) saturate(1.8) !important;
      -webkit-backdrop-filter: blur(20px) saturate(1.8) !important;
      pointer-events: auto !important;
      user-select: none !important;
      -webkit-user-select: none !important;
      -moz-user-select: none !important;
      isolation: isolate !important;
      resize: horizontal !important;
    `;

    this.chatPanel.innerHTML = this.createPanelHTML();
    this.createDrawerHandle();
    this.setupPanelEventListeners();
    this.setupMediaControls();
    document.body.appendChild(this.chatPanel);
    
    this.log('💬 Chat panel created');
  }

  createDrawerHandle() {
    // Create drawer handle element
    const drawerHandle = document.createElement('div');
    drawerHandle.id = 'drawer-handle';
    drawerHandle.innerHTML = `
      <div class="handle-grip">
        <div class="grip-line"></div>
        <div class="grip-line"></div>
        <div class="grip-line"></div>
      </div>
    `;
    
    // Style the drawer handle
    drawerHandle.style.cssText = `
      position: absolute;
      top: 50%;
      left: -20px;
      width: 16px;
      height: 80px;
      background: linear-gradient(135deg, rgba(79, 70, 229, 0.95), rgba(139, 92, 246, 0.95));
      border-radius: 8px 0 0 8px;
      cursor: grab;
      display: flex;
      align-items: center;
      justify-content: center;
      transform: translateY(-50%);
      transition: all 0.3s ease;
      z-index: 10;
      box-shadow: -3px 0 12px rgba(0, 0, 0, 0.3);
      user-select: none;
    `;
    
    this.chatPanel.appendChild(drawerHandle);
    this.setupDraggableHandle(drawerHandle);
  }

  createPanelHTML() {
    return `
      <style>
        @keyframes shine {
          0% {
            text-shadow: 0 0 10px rgba(196, 181, 253, 0.3);
            filter: brightness(1);
          }
          100% {
            text-shadow: 0 0 30px rgba(196, 181, 253, 0.8), 0 0 40px rgba(6, 182, 212, 0.4);
            filter: brightness(1.2);
          }
        }
        @keyframes slideUp {
          0% {
            opacity: 0;
            transform: translateY(20px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        @keyframes fadeInUp {
          0% {
            opacity: 0;
            transform: translateY(15px);
          }
          50% {
            opacity: 0.7;
            transform: translateY(8px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes pulse {
          0%, 100% {
            box-shadow: 
              0 1px 3px rgba(139, 92, 246, 0.1),
              inset 0 1px 0 rgba(255, 255, 255, 0.05);
          }
          50% {
            box-shadow: 
              0 2px 8px rgba(139, 92, 246, 0.15),
              inset 0 1px 0 rgba(255, 255, 255, 0.08);
          }
        }
        .resize-handle {
          position: absolute;
          left: 0;
          top: 0;
          bottom: 0;
          width: 6px;
          background: linear-gradient(135deg, rgba(79, 70, 229, 0.3), rgba(139, 92, 246, 0.3));
          cursor: ew-resize;
          opacity: 0;
          transition: opacity 0.3s ease;
          z-index: 10;
        }
        .resize-handle:hover {
          opacity: 1;
          background: linear-gradient(135deg, rgba(79, 70, 229, 0.6), rgba(139, 92, 246, 0.6));
        }
        .fullscreen {
          resize: none !important;
        }
      </style>
      
      <div class="resize-handle" id="resize-handle"></div>
      <div class="panel-header" style="
        padding: 12px 16px;
        border-bottom: 1px solid rgba(55, 65, 81, 0.3);
        background: linear-gradient(135deg, rgba(30, 27, 75, 0.8), rgba(49, 46, 129, 0.8), rgba(139, 92, 246, 0.1));
        display: flex;
        justify-content: space-between;
        align-items: center;
        backdrop-filter: blur(15px);
        box-shadow: 0 2px 20px rgba(79, 70, 229, 0.2);
      ">
        <div style="display: flex; align-items: center; gap: 12px;">
          <div style="
            width: 28px; height: 28px;
            background: linear-gradient(135deg, #4F46E5, #06B6D4, #8B5CF6);
            border-radius: 8px;
            display: flex; align-items: center; justify-content: center;
            color: white; font-weight: bold; font-size: 10px;
            box-shadow: 0 3px 12px rgba(79, 70, 229, 0.3);
          ">
            <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
              <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
            </svg>
          </div>
          <div>
            <h3 style="
              margin: 0; font-size: 18px; font-weight: 700; 
              background: linear-gradient(135deg, #ffffff, #c4b5fd, #06b6d4);
              -webkit-background-clip: text;
              -webkit-text-fill-color: transparent;
              background-clip: text;
              text-shadow: 0 0 20px rgba(196, 181, 253, 0.5);
              animation: shine 2s ease-in-out infinite alternate;
            ">Verce.ai</h3>
            <p style="margin: 0; font-size: 9px; color: #a5b4fc; font-weight: 500;">AI-powered video analysis</p>
          </div>
        </div>
        <div style="display: flex; align-items: center; gap: 8px;">
          <button id="fullscreen-btn" title="Toggle Fullscreen" style="
            width: 36px; height: 36px; border: none; 
            background: linear-gradient(135deg, rgba(79, 70, 229, 0.2), rgba(139, 92, 246, 0.2));
            cursor: pointer; border-radius: 8px; transition: all 0.3s ease; color: #c4b5fd;
            border: 1px solid rgba(139, 92, 246, 0.3);
          " onmouseover="this.style.background='linear-gradient(135deg, rgba(79, 70, 229, 0.4), rgba(139, 92, 246, 0.4))'; this.style.transform='scale(1.1)'" 
             onmouseout="this.style.background='linear-gradient(135deg, rgba(79, 70, 229, 0.2), rgba(139, 92, 246, 0.2))'; this.style.transform='scale(1)'">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z"/>
            </svg>
          </button>
          <button id="close-panel" style="
            width: 36px; height: 36px; border: none; 
            background: linear-gradient(135deg, rgba(239, 68, 68, 0.2), rgba(220, 38, 38, 0.2));
            cursor: pointer; border-radius: 8px; transition: all 0.3s ease; color: #fca5a5;
            border: 1px solid rgba(239, 68, 68, 0.3);
          " onmouseover="this.style.background='linear-gradient(135deg, rgba(239, 68, 68, 0.4), rgba(220, 38, 38, 0.4))'; this.style.transform='scale(1.1)'" 
             onmouseout="this.style.background='linear-gradient(135deg, rgba(239, 68, 68, 0.2), rgba(220, 38, 38, 0.2))'; this.style.transform='scale(1)'">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/>
            </svg>
          </button>
        </div>
      </div>
      
      <div class="video-info" style="
        padding: 20px 16px 24px 16px;
        border-bottom: 1px solid rgba(55, 65, 81, 0.3);
        background: linear-gradient(135deg, rgba(30, 27, 75, 0.6), rgba(55, 48, 163, 0.6));
        backdrop-filter: blur(5px);
        position: relative;
        overflow: hidden;
      ">
        <div class="music-wave-bg" style="
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: linear-gradient(90deg, 
            rgba(79, 70, 229, 0.1) 0%, 
            rgba(139, 92, 246, 0.1) 50%, 
            rgba(79, 70, 229, 0.1) 100%);
          animation: musicWave 3s ease-in-out infinite;
          z-index: 0;
        "></div>
        
        <div id="current-video-info" style="position: relative; z-index: 1;">
          <div id="video-title" style="
            font-weight:600; margin-bottom: 6px; color: #ffffff;
            font-size: 12px; line-height: 1.2; text-align: center;
            overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
            cursor: pointer; transition: all 0.3s ease;
          " onclick="this.style.whiteSpace = this.style.whiteSpace === 'nowrap' ? 'normal' : 'nowrap';"
            onmouseover="this.style.textShadow='0 0 8px #8b5cf6, 0 0 16px #6366f1';"
            onmouseout="this.style.textShadow='none';"
            >Loading...</div>

          <!-- Media Controls Bar -->
          <div class="media-controls" style="
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            margin: 4px 0;
            padding: 4px;
            background: rgba(0, 0, 0, 0.3);
            border-radius: 15px;
            backdrop-filter: blur(10px);
          ">
            <!-- Shuffle Button -->
            <button id="shuffle-btn" class="control-btn" style="
              width: 24px; height: 24px; border: none; background: transparent;
              cursor: pointer; border-radius: 50%; transition: all 0.3s ease;
              display: flex; align-items: center; justify-content: center;
              color: #a5b4fc;
            " title="Shuffle">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
                <path d="M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z"/>
              </svg>
            </button>
            
            <!-- Previous Button -->
            <button id="prev-btn" class="control-btn" style="
              width: 28px; height: 28px; border: none; background: transparent;
              cursor: pointer; border-radius: 50%; transition: all 0.3s ease;
              display: flex; align-items: center; justify-content: center;
              color: #ffffff;
            " title="Previous">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"/>
              </svg>
            </button>
            
            <!-- Play/Pause Button -->
            <button id="play-pause-btn" class="control-btn" style="
              width: 36px; height: 36px; border: 2px solid rgba(255, 255, 255, 0.4);
              background: rgba(255, 255, 255, 0.9); color: #000000;
              cursor: pointer; border-radius: 50%; transition: all 0.3s ease;
              display: flex; align-items: center; justify-content: center;
              box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
              opacity: 1;
            " title="Play/Pause">
              <svg id="play-icon" viewBox="0 0 24 24" width="16" height="16" fill="#000000" style="pointer-events: none;">
                <path d="M8 5v14l11-7z"/>
              </svg>
              <svg id="pause-icon" viewBox="0 0 24 24" width="16" height="16" fill="#000000" style="display: none; pointer-events: none;">
                <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>
              </svg>
            </button>
            
            <!-- Next Button -->
            <button id="next-btn" class="control-btn" style="
              width: 28px; height: 28px; border: none; background: transparent;
              cursor: pointer; border-radius: 50%; transition: all 0.3s ease;
              display: flex; align-items: center; justify-content: center;
              color: #ffffff;
            " title="Next">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
                <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/>
              </svg>
            </button>
            
            <!-- Repeat Button -->
            <button id="repeat-btn" class="control-btn" style="
              width: 24px; height: 24px; border: none; background: transparent;
              cursor: pointer; border-radius: 50%; transition: all 0.3s ease;
              display: flex; align-items: center; justify-content: center;
              color: #a5b4fc;
            " title="Repeat">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
                <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z"/>
              </svg>
            </button>
          </div>
          
          <!-- Progress Bar -->
          <div class="progress-container" style="
            display: flex; align-items: center; gap: 6px;
            margin: 6px 0; font-size: 10px; color: #a5b4fc;
          ">
            <span id="current-time" style="
              font-family: monospace; font-weight: 500; min-width: 32px;
            ">0:00</span>
            
            <div class="progress-bar-container" style="
              flex: 1; height: 3px; background: rgba(255,255,255,0.2);
              border-radius: 2px; cursor: pointer; position: relative;
            " id="progress-container">
              <div id="progress-bar" style="
                height: 100%; background: #ffffff;
                border-radius: 2px; width: 0%;
                transition: width 0.1s ease;
              "></div>
              <div id="progress-handle" style="
                position: absolute; top: -3px; right: -5px;
                width: 9px; height: 9px; background: #ffffff;
                border-radius: 50%; transform: translateX(50%);
                opacity: 0; transition: opacity 0.3s ease;
              "></div>
            </div>
            
            <span id="total-duration" style="
              font-family: monospace; font-weight: 500; min-width: 32px;
            ">0:00</span>
          </div>
          
          <div id="video-metadata" style="
             font-size: 9px; color: #c4b5fd; text-align: center;
             opacity: 0.85; margin-top: 8px; margin-bottom: 28px; letter-spacing: 0.5px;
          ">Analyzing...</div>
        </div>
      </div>
      
      <!-- Video Info Toggle Button -->
      <div id="video-info-toggle" style="
        position: absolute;
        right: -15px;
        top: 50%;
        transform: translateY(-50%);
        width: 30px;
        height: 60px;
        background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #3b82f6 100%);
        border: 2px solid rgba(139, 92, 246, 0.4);
        border-radius: 30px 0 0 30px;
        cursor: grab;
        display: flex;
        align-items: center;
        justify-content: center;
        backdrop-filter: blur(15px);
        transition: all 0.3s ease;
        z-index: 100;
        user-select: none;
        box-shadow: 0 6px 20px rgba(99, 102, 241, 0.3), 
                    inset 0 1px 0 rgba(255, 255, 255, 0.1);
      " title="Toggle Video Info">
        <svg id="toggle-icon" viewBox="0 0 24 24" width="14" height="14" fill="white" style="transition: all 0.3s ease;">
          <path id="chevron-path" d="M9.4 18L8 16.6l4.6-4.6L8 7.4L9.4 6l6 6z"/>
        </svg>
      </div>
      
      <div class="chat-container" style="
        flex: 1;
        display: flex;
        flex-direction: column;
        min-height: 0;
        background: transparent;
      ">
        <div id="chat-messages" style="
          flex: 1 !important;
          overflow-y: auto !important;
          padding: 8px !important;
          display: flex !important;
          flex-direction: column !important;
          gap: 8px !important;
          background: transparent !important;
          position: relative !important;
          z-index: 1 !important;
          min-height: 200px !important;
          max-height: none !important;
          width: 100% !important;
          box-sizing: border-box !important;
          pointer-events: auto !important;
          user-select: text !important;
          -webkit-user-select: text !important;
          -moz-user-select: text !important;
        "></div>
        
        <div class="typing-indicator" id="typing-indicator" style="
          display: none;
          padding: 0 8px 4px;
          color: #a5b4fc;
          font-size: 10px;
        ">
          <div style="display: flex; align-items: center; gap: 4px;">
            <div class="typing-dots">
              <span></span><span></span><span></span>
            </div>
            Analyzing...
          </div>
        </div>
        
        <div id="recommended-questions" style="
          display: none;
          padding: 0;
          margin: 0;
          background: transparent;
          border: none;
          animation: fadeInUp 0.4s ease-out;
        ">
          <div id="questions-container" style="
            padding: 8px 12px 12px 12px;
            background: linear-gradient(to bottom, 
              transparent 0%, 
              rgba(17, 24, 39, 0.05) 20%,
              rgba(17, 24, 39, 0.1) 40%,
              rgba(17, 24, 39, 0.15) 60%,
              rgba(17, 24, 39, 0.2) 80%,
              rgba(17, 24, 39, 0.25) 100%);
            backdrop-filter: blur(5px);
            position: relative;
          "></div>
        </div>
        
        <div class="input-container" style="
          display: flex;
          padding: 8px;
          gap: 8px;
          border-top: 1px solid rgba(55, 65, 81, 0.3);
          align-items: flex-end;
          background: rgba(31, 41, 55, 0.6);
          backdrop-filter: blur(10px);
        ">
          <textarea id="chat-input" placeholder="Ask about this video..." rows="2" style="
            flex: 1;
            border: 1px solid rgba(75, 85, 99, 0.5);
            border-radius: 20px;
            padding: 8px 12px;
            resize: none;
            font-family: inherit;
            font-size: 14px;
            outline: none;
            max-height: 100px;
            background: rgba(55, 65, 81, 0.7);
            color: #e2e8f0;
            backdrop-filter: blur(5px);
          "></textarea>
          <button id="send-btn" style="
            width: 40px; height: 40px;
            border: none;
            background: linear-gradient(135deg, #6366f1, #8b5cf6);
            color: white;
            border-radius: 50%;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: transform 0.2s ease;
          " onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor">
              <path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"/>
            </svg>
          </button>
        </div>
      </div>
    `;
  }

  setupPanelEventListeners() {
    // Close button
    this.chatPanel.querySelector('#close-panel').addEventListener('click', () => {
      this.hidePanel();
    });

    // Fullscreen button
    this.chatPanel.querySelector('#fullscreen-btn').addEventListener('click', () => {
      this.toggleFullscreen();
    });

    // Resize handle
    this.setupResizeHandle();

    // Send button
    this.chatPanel.querySelector('#send-btn').addEventListener('click', () => {
      this.sendMessage();
    });

    // Enter key in input
    const input = this.chatPanel.querySelector('#chat-input');
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        this.sendMessage();
      }
    });

    // Auto-resize textarea
    input.addEventListener('input', () => {
      input.style.height = 'auto';
      input.style.height = Math.min(input.scrollHeight, 100) + 'px';
    });

    // Video info toggle button
    this.setupVideoInfoToggle();
  }

  setupVideoInfoToggle() {
    const toggleBtn = this.chatPanel.querySelector('#video-info-toggle');
    const videoInfo = this.chatPanel.querySelector('.video-info');
    const toggleIcon = this.chatPanel.querySelector('#toggle-icon');
    
    if (!toggleBtn || !videoInfo || !toggleIcon) return;

    let isVideoInfoVisible = true;
    let isDragging = false;
    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let startTop = 0;
    let currentEdge = 'right'; // Track which edge the button is on
    let dragThreshold = 5; // Minimum distance to consider as drag
    let hasMoved = false;

    // Initialize chevron - since video info is visible, show right chevron (to close)
    const chevronPath = toggleIcon.querySelector('#chevron-path');
    if (chevronPath) {
      chevronPath.setAttribute('d', 'M9.4 18L8 16.6l4.6-4.6L8 7.4L9.4 6l6 6z');
    }

    // Toggle functionality
    toggleBtn.addEventListener('click', (e) => {
      if (!hasMoved) {
        isVideoInfoVisible = !isVideoInfoVisible;
        const chevronPath = toggleIcon.querySelector('#chevron-path');
        
        if (isVideoInfoVisible) {
          // Show video info - show '>' (right chevron) to close
          videoInfo.style.display = 'block';
          videoInfo.style.opacity = '1';
          videoInfo.style.transform = 'translateY(0)';
          // Right chevron (to close)
          chevronPath.setAttribute('d', 'M9.4 18L8 16.6l4.6-4.6L8 7.4L9.4 6l6 6z');
          toggleBtn.title = 'Hide Video Info';
        } else {
          // Hide video info - show '<' (left chevron) to open
          videoInfo.style.transform = 'translateY(-100%)';
          videoInfo.style.opacity = '0';
          setTimeout(() => {
            if (!isVideoInfoVisible) {
              videoInfo.style.display = 'none';
            }
          }, 300);
          // Left chevron (to open)
          chevronPath.setAttribute('d', 'M14.6 18L16 16.6L11.4 12l4.6-4.6L14.6 6l-6 6z');
          toggleBtn.title = 'Show Video Info';
        }
      }
    });

    // Dragging functionality
    toggleBtn.addEventListener('mousedown', startDrag);
    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', endDrag);

    // Touch events for mobile
    toggleBtn.addEventListener('touchstart', startDrag, { passive: false });
    document.addEventListener('touchmove', drag, { passive: false });
    document.addEventListener('touchend', endDrag);

    function startDrag(e) {
      isDragging = true;
      hasMoved = false;
      toggleBtn.style.cursor = 'grabbing';
      toggleBtn.style.transition = 'none';

      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      
      // Get current position of button relative to panel
      const panelRect = toggleBtn.closest('.chat-panel').getBoundingClientRect();
      const btnRect = toggleBtn.getBoundingClientRect();
      
      startX = clientX;
      startY = clientY;
      startLeft = btnRect.left - panelRect.left;
      startTop = btnRect.top - panelRect.top;

      e.preventDefault();
    }

    function drag(e) {
      if (!isDragging) return;

      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      
      const deltaX = clientX - startX;
      const deltaY = clientY - startY;
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

      // Only start actual dragging if moved beyond threshold
      if (distance > dragThreshold) {
        hasMoved = true;
        
        const newLeft = startLeft + deltaX;
        const newTop = startTop + deltaY;

        // Get panel dimensions
        const panelRect = toggleBtn.closest('.chat-panel').getBoundingClientRect();
        const btnWidth = toggleBtn.offsetWidth;
        const btnHeight = toggleBtn.offsetHeight;

        // Constrain to panel bounds
        const margin = 5;
        const constrainedLeft = Math.max(-btnWidth/2, Math.min(panelRect.width - btnWidth/2, newLeft));
        const constrainedTop = Math.max(margin, Math.min(panelRect.height - btnHeight - margin, newTop));

        // Update position
        toggleBtn.style.left = `${constrainedLeft}px`;
        toggleBtn.style.top = `${constrainedTop}px`;
        toggleBtn.style.right = 'auto';
        toggleBtn.style.transform = 'none';
      }

      e.preventDefault();
    }

    function endDrag(e) {
      if (!isDragging) return;
      
      isDragging = false;
      toggleBtn.style.cursor = 'grab';
      toggleBtn.style.transition = 'all 0.3s ease';

      // Only snap to edge if actually moved
      if (hasMoved) {
        snapToNearestEdge();
      }

      // Small delay to prevent click event after drag
      setTimeout(() => {
        hasMoved = false;
      }, 100);
    }

    function snapToNearestEdge() {
      const panelRect = toggleBtn.closest('.chat-panel').getBoundingClientRect();
      const btnRect = toggleBtn.getBoundingClientRect();
      const btnWidth = toggleBtn.offsetWidth;
      const btnHeight = toggleBtn.offsetHeight;

      // Calculate distances to each edge
      const leftDist = btnRect.left - panelRect.left;
      const rightDist = panelRect.right - btnRect.right;
      const topDist = btnRect.top - panelRect.top;
      const bottomDist = panelRect.bottom - btnRect.bottom;

      // Find the closest edge
      const minDist = Math.min(leftDist, rightDist, topDist, bottomDist);
      const currentTop = btnRect.top - panelRect.top;
      const currentLeft = btnRect.left - panelRect.left;

      // Snap to the closest edge and update styling
      if (minDist === leftDist) {
        // Snap to left edge
        toggleBtn.style.left = `-${btnWidth/2}px`;
        toggleBtn.style.borderRadius = '0 15px 15px 0';
        currentEdge = 'left';
      } else if (minDist === rightDist) {
        // Snap to right edge
        toggleBtn.style.left = `${panelRect.width - btnWidth/2}px`;
        toggleBtn.style.borderRadius = '15px 0 0 15px';
        currentEdge = 'right';
      } else if (minDist === topDist) {
        // Snap to top edge
        toggleBtn.style.top = `-${btnHeight/2}px`;
        toggleBtn.style.left = `${currentLeft}px`;
        toggleBtn.style.borderRadius = '0 0 15px 15px';
        currentEdge = 'top';
      } else {
        // Snap to bottom edge
        toggleBtn.style.top = `${panelRect.height - btnHeight/2}px`;
        toggleBtn.style.left = `${currentLeft}px`;
        toggleBtn.style.borderRadius = '15px 15px 0 0';
        currentEdge = 'bottom';
      }

      toggleBtn.style.right = 'auto';
      toggleBtn.style.transform = 'none';
    }

    // Hover effects
    toggleBtn.addEventListener('mouseenter', () => {
      if (!isDragging) {
        toggleBtn.style.background = `linear-gradient(135deg, #7c3aed 0%, #a855f7 50%, #6366f1 100%)`;
        toggleBtn.style.borderColor = 'rgba(168, 85, 247, 0.6)';
        toggleBtn.style.boxShadow = `0 8px 25px rgba(99, 102, 241, 0.4), 
                                   inset 0 1px 0 rgba(255, 255, 255, 0.2)`;
        toggleBtn.style.transform = 'scale(1.1)';
      }
    });

    toggleBtn.addEventListener('mouseleave', () => {
      if (!isDragging) {
        toggleBtn.style.background = `linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #3b82f6 100%)`;
        toggleBtn.style.borderColor = 'rgba(139, 92, 246, 0.4)';
        toggleBtn.style.boxShadow = `0 6px 20px rgba(99, 102, 241, 0.3), 
                                   inset 0 1px 0 rgba(255, 255, 255, 0.1)`;
        toggleBtn.style.transform = 'none';
      }
    });
  }

  togglePanel() {
    if (this.isPanelOpen) {
      this.hidePanel();
    } else {
      this.showPanel();
    }
  }

  toggleFullscreen() {
    if (!this.chatPanel) return;
    
    const isFullscreen = this.chatPanel.classList.contains('fullscreen');
    
    if (isFullscreen) {
      // Exit fullscreen
      this.chatPanel.classList.remove('fullscreen');
      this.chatPanel.style.width = '400px';
      this.chatPanel.style.height = '100vh';
      this.chatPanel.style.top = '0';
      this.chatPanel.style.right = '20px';
      this.chatPanel.style.left = 'auto';
      this.chatPanel.style.bottom = 'auto';
      this.chatPanel.style.transform = 'none';
      
      // Update button icon to expand
      const fullscreenBtn = this.chatPanel.querySelector('#fullscreen-btn svg path');
      if (fullscreenBtn) {
        fullscreenBtn.setAttribute('d', 'M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z');
      }
    } else {
      // Enter fullscreen
      this.chatPanel.classList.add('fullscreen');
      this.chatPanel.style.width = '100vw';
      this.chatPanel.style.height = '100vh';
      this.chatPanel.style.top = '0';
      this.chatPanel.style.left = '0';
      this.chatPanel.style.right = 'auto';
      this.chatPanel.style.bottom = 'auto';
      this.chatPanel.style.transform = 'none';
      
      // Update button icon to minimize
      const fullscreenBtn = this.chatPanel.querySelector('#fullscreen-btn svg path');
      if (fullscreenBtn) {
        fullscreenBtn.setAttribute('d', 'M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z');
      }
    }
    
    this.log(`📱 Panel ${isFullscreen ? 'exited' : 'entered'} fullscreen mode`);
  }

  setupResizeHandle() {
    const resizeHandle = this.chatPanel.querySelector('#resize-handle');
    if (!resizeHandle) return;

    let isResizing = false;
    let startX = 0;
    let startWidth = 0;

    const startResize = (e) => {
      isResizing = true;
      startX = e.clientX || e.touches[0].clientX;
      startWidth = parseInt(document.defaultView.getComputedStyle(this.chatPanel).width, 10);
      document.addEventListener('mousemove', doResize);
      document.addEventListener('mouseup', stopResize);
      document.addEventListener('touchmove', doResize);
      document.addEventListener('touchend', stopResize);
      e.preventDefault();
    };

    const doResize = (e) => {
      if (!isResizing) return;
      const clientX = e.clientX || e.touches[0].clientX;
      const width = startWidth - (clientX - startX);
      const minWidth = 300;
      const maxWidth = window.innerWidth * 0.9;
      
      if (width >= minWidth && width <= maxWidth) {
        this.chatPanel.style.width = width + 'px';
      }
    };

    const stopResize = () => {
      isResizing = false;
      document.removeEventListener('mousemove', doResize);
      document.removeEventListener('mouseup', stopResize);
      document.removeEventListener('touchmove', doResize);
      document.removeEventListener('touchend', stopResize);
    };

    resizeHandle.addEventListener('mousedown', startResize);
    resizeHandle.addEventListener('touchstart', startResize);
  }

  async showPanel() {
    if (!this.chatPanel) {
      this.createChatPanel();
    }

    this.chatPanel.style.display = 'flex';
    this.isPanelOpen = true;
    
    // Adjust video layout
    this.adjustVideoLayout(true);
    
    // Animate panel in
    requestAnimationFrame(() => {
      this.chatPanel.style.transform = 'translateX(0)';
    });

    // Force refresh video data when panel opens
    if (this.isWatchPage()) {
      this.log('🔄 Refreshing video data on panel open...');
      await this.analyzeCurrentVideo();
    }

    // Update video info
    this.updateVideoInfo();
    
    this.log('📱 Panel opened');
  }

  hidePanel() {
    if (!this.chatPanel) return;
    
    this.chatPanel.style.transform = 'translateX(100%)';
    this.isPanelOpen = false;
    
    // Stop time updater
    this.stopTimeUpdater();
    
    // Restore video layout
    this.adjustVideoLayout(false);
    
    setTimeout(() => {
      this.chatPanel.style.display = 'none';
    }, this.config.animations.panelSlideSpeed);
    
    this.log('📱 Panel closed');
  }

  adjustVideoLayout(panelOpen) {
    const videoContainer = document.querySelector(this.config.selectors.videoContainer);
    const primaryCol = document.querySelector('#primary');
    
    if (videoContainer && primaryCol) {
      if (panelOpen) {
        primaryCol.style.width = this.config.ui.videoLayout.adjustedWidth;
        primaryCol.style.transition = this.config.ui.videoLayout.transition;
      } else {
        primaryCol.style.width = '';
        primaryCol.style.transition = '';
      }
    }
  }

  async analyzeCurrentVideo() {
    if (this.isAnalyzing) return;
    
    this.isAnalyzing = true;
    this.log('🔍 Starting video analysis...');
    
    try {
      this.videoData = await this.extractVideoData();
      this.log('📊 Video data extracted:', this.videoData);
      
      if (this.chatPanel) {
        this.updateVideoInfo();
        // Chapters are extracted but not displayed in UI
        this.displayChapters(); // Logs chapters but doesn't show them
      }
      
    } catch (error) {
      this.log(`❌ Error analyzing video: ${error.message}`, 'error');
    } finally {
      this.isAnalyzing = false;
    }
  }

  async extractVideoData() {
    // Wait for video elements to load
    await this.waitForElement('video');
    
    // Wait for title and description to load with retries
    await this.waitForVideoMetadata();
    
    const data = {
      // Basic video info with fallbacks
      title: this.getElementText(this.config.selectors.videoTitle) || this.getFallbackTitle(),
      description: this.getElementText(this.config.selectors.videoDescription) || this.getFallbackDescription(),
      channel: this.getElementText(this.config.selectors.channelName) || this.getFallbackChannel(),
      duration: this.getElementText(this.config.selectors.videoDuration) || this.getFallbackDuration(),
      views: this.getElementText(this.config.selectors.viewCount) || this.getFallbackViews(),
      url: window.location.href,
      timestamp: Date.now(),
      chapters: this.extractChapters(),
      
      // Extended metadata
      publishDate: this.getElementText(this.config.selectors.publishDate),
      likeCount: this.getElementText(this.config.selectors.likeCount),
      subscriberCount: this.getElementText(this.config.selectors.subscriberCount),
      videoCategory: this.getElementText(this.config.selectors.videoCategory),
      videoLanguage: this.getVideoLanguage(),
      videoId: this.getVideoId(),
      uploadDate: this.getMetaContent('uploadDate'),
      genre: this.getMetaContent('genre'),
      
      // Channel info
      channelUrl: this.getElementAttribute(this.config.selectors.channelUrl, 'href'),
      channelAvatar: this.getElementAttribute(this.config.selectors.channelAvatar, 'src'),
      
      // Playback info
      currentTime: this.getCurrentVideoTime(),
      playbackRate: this.getPlaybackRate(),
      videoQuality: this.getVideoQuality(),
      
      // Content analysis
      tags: this.extractVideoTags(),
      hashtags: this.extractHashtags(),
      links: this.extractLinks(),
      mentions: this.extractMentions(),
      
      // Engagement metrics
      commentCount: this.getCommentCount(),
      topComments: this.getTopComments(),
      
      // Technical details
      videoResolution: this.getVideoResolution(),
      videoBitrate: this.getVideoBitrate(),
      audioLanguage: this.getAudioLanguage(),
      captionsAvailable: this.areCaptionsAvailable(),
      currentCaptions: this.getCurrentCaptions(),
      
      // Context
      recommendedVideos: this.getRecommendedVideos(),
      playlistInfo: this.getPlaylistInfo(),
      
      // Accessibility
      hasTranscript: this.hasTranscript(),
      captionLanguages: this.getCaptionLanguages()
    };

    // Enhanced analysis
    data.isEducational = this.detectEducationalContent(data.title, data.description);
    data.contentType = this.detectContentType(data);
    data.targetAudience = this.detectTargetAudience(data);
    data.estimatedWatchTime = this.calculateWatchTime(data.duration);
    data.keyTopics = this.extractKeyTopics(data.title, data.description);
    
    return data;
  }

  getElementText(selectors) {
    if (typeof selectors === 'string') {
      selectors = [selectors];
    }
    
    for (const selector of selectors) {
      try {
        const element = document.querySelector(selector);
        if (element && element.textContent && element.textContent.trim()) {
          this.log(`✅ Found text with selector: ${selector}`);
          return element.textContent.trim();
        } else {
          this.log(`❌ No text found with selector: ${selector}`);
        }
      } catch (error) {
        this.log(`⚠️  Error with selector: ${selector} - ${error.message}`);
      }
    }
    
    return null;
  }

  getElementAttribute(selectors, attribute) {
    if (typeof selectors === 'string') {
      selectors = [selectors];
    }
    
    for (const selector of selectors) {
      try {
        const element = document.querySelector(selector);
        if (element && element.getAttribute(attribute)) {
          this.log(`✅ Found attribute ${attribute} with selector: ${selector}`);
          return element.getAttribute(attribute);
        } else {
          this.log(`❌ No attribute ${attribute} found with selector: ${selector}`);
        }
      } catch (error) {
        this.log(`⚠️  Error with selector: ${selector} - ${error.message}`);
      }
    }
    
    return null;
  }

  getMetaContent(property) {
    const meta = document.querySelector(`meta[itemprop="${property}"], meta[property="og:${property}"], meta[name="${property}"]`);
    return meta ? meta.getAttribute('content') : null;
  }

  getVideoId() {
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('v') || this.getMetaContent('videoId');
  }

  getCurrentVideoTime() {
    try {
      const video = document.querySelector('video');
      if (video && video.currentTime) {
        const minutes = Math.floor(video.currentTime / 60);
        const seconds = Math.floor(video.currentTime % 60);
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
      }
      return '0:00';
    } catch (error) {
      return '0:00';
    }
  }

  getPlaybackRate() {
    const video = document.querySelector('video');
    return video ? video.playbackRate : 1;
  }

  getVideoQuality() {
    const qualityButton = document.querySelector('.ytp-settings-button');
    if (qualityButton) {
      // Try to get current quality from settings
      const activeQuality = document.querySelector('.ytp-menuitem[aria-checked="true"]');
      return activeQuality ? activeQuality.textContent.trim() : null;
    }
    return null;
  }

  getVideoResolution() {
    const video = document.querySelector('video');
    if (video) {
      return {
        width: video.videoWidth,
        height: video.videoHeight,
        aspectRatio: (video.videoWidth / video.videoHeight).toFixed(2)
      };
    }
    return null;
  }

  getVideoBitrate() {
    const video = document.querySelector('video');
    if (video && video.getVideoPlaybackQuality) {
      const quality = video.getVideoPlaybackQuality();
      return {
        droppedVideoFrames: quality.droppedVideoFrames,
        totalVideoFrames: quality.totalVideoFrames,
        corruptedVideoFrames: quality.corruptedVideoFrames
      };
    }
    return null;
  }

  getAudioLanguage() {
    const video = document.querySelector('video');
    if (video && video.audioTracks && video.audioTracks.length > 0) {
      return video.audioTracks[0].language;
    }
    return null;
  }

  areCaptionsAvailable() {
    const captionButton = document.querySelector('.ytp-subtitles-button');
    return captionButton && !captionButton.classList.contains('ytp-button-disabled');
  }

  getCaptionLanguages() {
    const captionTracks = document.querySelectorAll('track[kind="captions"], track[kind="subtitles"]');
    return Array.from(captionTracks).map(track => ({
      language: track.srclang,
      label: track.label
    }));
  }

  hasTranscript() {
    // Check if transcript is available
    return document.querySelector('[aria-label*="transcript"], [data-transcript]') !== null;
  }

  extractHashtags() {
    const description = this.getElementText(this.config.selectors.videoDescription);
    if (!description) return [];
    
    const hashtags = description.match(/#[\w]+/g) || [];
    return hashtags.slice(0, 10); // Limit to first 10 hashtags
  }

  extractLinks() {
    const description = this.getElementText(this.config.selectors.videoDescription);
    if (!description) return [];
    
    const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/g;
    const links = description.match(urlRegex) || [];
    return links.slice(0, 5); // Limit to first 5 links
  }

  extractMentions() {
    const description = this.getElementText(this.config.selectors.videoDescription);
    if (!description) return [];
    
    const mentionRegex = /@[\w]+/g;
    const mentions = description.match(mentionRegex) || [];
    return mentions.slice(0, 5); // Limit to first 5 mentions
  }

  extractVideoTags() {
    try {
      const tags = [];
      
      // Try meta tags first
      const metaTags = document.querySelectorAll('meta[property="og:video:tag"], meta[name="keywords"]');
      metaTags.forEach(tag => {
        const content = tag.getAttribute('content');
        if (content) {
          const tagList = content.split(',').map(t => t.trim()).filter(t => t.length > 0);
          tags.push(...tagList);
        }
      });
      
      // Try to extract from description
      const description = this.getElementText(this.config.selectors.videoDescription);
      if (description) {
        // Look for common tag patterns
        const tagPatterns = [
          /#[\w]+/g,  // hashtags
          /\b(tutorial|programming|javascript|python|coding|tech|music|gaming|vlog|review)\b/gi
        ];
        
        tagPatterns.forEach(pattern => {
          const matches = description.match(pattern) || [];
          tags.push(...matches.map(match => match.replace('#', '').toLowerCase()));
        });
      }
      
      // Remove duplicates and limit
      return [...new Set(tags)].slice(0, 10);
    } catch (error) {
      this.log(`⚠️ Error extracting video tags: ${error.message}`, 'warn');
      return [];
    }
  }

  getCommentCount() {
    const commentsHeader = document.querySelector('ytd-comments-header-renderer h2, #count .count-text');
    if (commentsHeader) {
      const text = commentsHeader.textContent;
      const match = text.match(/[\d,]+/);
      return match ? match[0] : null;
    }
    return null;
  }

  getTopComments() {
    try {
      const comments = [];
      const commentElements = document.querySelectorAll('ytd-comment-thread-renderer');
      
      for (let i = 0; i < Math.min(3, commentElements.length); i++) {
        const contentElement = commentElements[i].querySelector('#content-text');
        const authorElement = commentElements[i].querySelector('#author-text');
        
        if (contentElement && authorElement) {
          comments.push({
            author: authorElement.textContent.trim(),
            content: contentElement.textContent.trim().substring(0, 100) + '...'
          });
        }
      }
      
      return comments;
    } catch (error) {
      return [];
    }
  }

  getCurrentCaptions() {
    try {
      const captionElements = document.querySelectorAll('.ytp-caption-segment');
      if (captionElements.length > 0) {
        const currentCaptions = Array.from(captionElements)
          .map(el => el.textContent.trim())
          .filter(text => text.length > 0)
          .join(' ');
        return currentCaptions.substring(0, 200) + (currentCaptions.length > 200 ? '...' : '');
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  getRecommendedVideos() {
    const recommended = [];
    const videoElements = document.querySelectorAll('ytd-compact-video-renderer, ytd-video-meta-block');
    
    for (let i = 0; i < Math.min(3, videoElements.length); i++) {
      const titleElement = videoElements[i].querySelector('a#video-title, h3 a');
      const channelElement = videoElements[i].querySelector('a.ytd-channel-name, .ytd-video-meta-block a');
      
      if (titleElement) {
        recommended.push({
          title: titleElement.textContent.trim(),
          url: titleElement.href,
          channel: channelElement ? channelElement.textContent.trim() : null
        });
      }
    }
    
    return recommended;
  }

  getPlaylistInfo() {
    const playlistTitle = document.querySelector('ytd-playlist-panel-renderer h3, .playlist-title');
    const playlistStats = document.querySelector('.ytd-playlist-panel-renderer .index-message, .playlist-stats');
    
    if (playlistTitle) {
      return {
        title: playlistTitle.textContent.trim(),
        stats: playlistStats ? playlistStats.textContent.trim() : null,
        isInPlaylist: true
      };
    }
    
    return { isInPlaylist: false };
  }

  detectContentType(data) {
    const title = (data.title || '').toLowerCase();
    const description = (data.description || '').toLowerCase();
    const content = title + ' ' + description;
    
    const types = {
      tutorial: ['tutorial', 'how to', 'guide', 'walkthrough', 'step by step'],
      review: ['review', 'unboxing', 'first look', 'hands on'],
      entertainment: ['funny', 'comedy', 'entertainment', 'fun', 'viral'],
      news: ['news', 'breaking', 'update', 'report', 'latest'],
      music: ['music', 'song', 'album', 'artist', 'concert'],
      gaming: ['gaming', 'gameplay', 'game', 'play', 'stream'],
      vlog: ['vlog', 'daily', 'day in', 'life', 'personal'],
      documentary: ['documentary', 'history', 'investigation', 'deep dive'],
      lecture: ['lecture', 'class', 'university', 'professor', 'academic'],
      podcast: ['podcast', 'interview', 'discussion', 'talk']
    };
    
    for (const [type, keywords] of Object.entries(types)) {
      if (keywords.some(keyword => content.includes(keyword))) {
        return type;
      }
    }
    
    return 'general';
  }

  detectTargetAudience(data) {
    const content = ((data.title || '') + ' ' + (data.description || '')).toLowerCase();
    
    if (content.includes('beginner') || content.includes('intro') || content.includes('basic')) {
      return 'beginner';
    } else if (content.includes('advanced') || content.includes('expert') || content.includes('pro')) {
      return 'advanced';
    } else if (content.includes('intermediate') || content.includes('next level')) {
      return 'intermediate';
    } else if (content.includes('kids') || content.includes('children') || content.includes('family')) {
      return 'family';
    }
    
    return 'general';
  }

  calculateWatchTime(duration) {
    if (!duration) return null;
    
    const parts = duration.split(':').map(Number);
    let totalSeconds = 0;
    
    if (parts.length === 2) {
      totalSeconds = parts[0] * 60 + parts[1];
    } else if (parts.length === 3) {
      totalSeconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
    
    const minutes = Math.floor(totalSeconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    } else {
      return `${minutes}m`;
    }
  }

  extractKeyTopics(title, description) {
    const content = ((title || '') + ' ' + (description || '')).toLowerCase();
    const topics = [];
    
    // Common technical topics
    const techTopics = [
      'javascript', 'python', 'react', 'html', 'css', 'programming', 'coding',
      'ai', 'machine learning', 'data science', 'web development', 'mobile',
      'blockchain', 'cryptocurrency', 'cybersecurity', 'cloud computing'
    ];
    
    // Educational subjects
    const subjects = [
      'mathematics', 'physics', 'chemistry', 'biology', 'history', 'geography',
      'economics', 'business', 'marketing', 'finance', 'psychology', 'philosophy'
    ];
    
    // Skills
    const skills = [
      'design', 'photography', 'cooking', 'fitness', 'music', 'art', 'writing',
      'public speaking', 'productivity', 'time management', 'leadership'
    ];
    
    const allTopics = [...techTopics, ...subjects, ...skills];
    
    allTopics.forEach(topic => {
      if (content.includes(topic)) {
        topics.push(topic);
      }
    });
    
    return topics.slice(0, 5); // Limit to top 5 topics
  }

  extractChapters() {
    const description = this.getElementText(this.config.selectors.videoDescription);
    if (!description) return [];
    
    const chapters = [];
    const regex = this.config.videoAnalysis.chapterRegex;
    let match;
    
    while ((match = regex.exec(description)) !== null && chapters.length < this.config.videoAnalysis.maxChapters) {
      chapters.push({
        timestamp: match[1],
        title: match[2].trim().substring(0, 100),
        seconds: this.timeToSeconds(match[1])
      });
    }
    
    return chapters;
  }

  timeToSeconds(timeStr) {
    const parts = timeStr.split(':').map(Number);
    if (parts.length === 2) {
      return parts[0] * 60 + parts[1];
    } else if (parts.length === 3) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
    return 0;
  }

  detectEducationalContent(title, description) {
    const content = ((title || '') + ' ' + (description || '')).toLowerCase();
    return this.config.videoAnalysis.educationalKeywords.some(keyword => 
      content.includes(keyword)
    );
  }

  updateVideoInfo() {
    if (!this.videoData || !this.chatPanel) return;
    
    const titleEl = this.chatPanel.querySelector('#video-title');
    const currentTimeEl = this.chatPanel.querySelector('#current-time');
    const videoMetadataEl = this.chatPanel.querySelector('#video-metadata');
    
    if (titleEl) {
      titleEl.textContent = this.videoData.title || 'Unknown Title';
    }
    
    if (videoMetadataEl) {
      const metadata = [];
      if (this.videoData.channel) metadata.push(`${this.videoData.channel}`);
      if (this.videoData.duration) metadata.push(`${this.videoData.duration}`);
      if (this.videoData.views) metadata.push(`${this.videoData.views}`);
      if (this.videoData.isEducational) metadata.push('Educational');
      
      videoMetadataEl.textContent = metadata.join(' • ');
    }
    
    // Start updating current time
    this.startTimeUpdater();
  }
  
  startTimeUpdater() {
    if (this.timeUpdaterInterval) {
      clearInterval(this.timeUpdaterInterval);
    }
    
    this.timeUpdaterInterval = setInterval(() => {
      if (!this.chatPanel) return;
      
      const video = document.querySelector('video');
      const currentTimeEl = this.chatPanel.querySelector('#current-time');
      const totalDurationEl = this.chatPanel.querySelector('#total-duration');
      const progressBar = this.chatPanel.querySelector('#progress-bar');
      const progressHandle = this.chatPanel.querySelector('#progress-handle');
      
      if (video && currentTimeEl) {
        // Update current time
        const currentMinutes = Math.floor(video.currentTime / 60);
        const currentSeconds = Math.floor(video.currentTime % 60);
        currentTimeEl.textContent = `${currentMinutes}:${currentSeconds.toString().padStart(2, '0')}`;
        
        // Update total duration
        if (totalDurationEl && video.duration) {
          const totalMinutes = Math.floor(video.duration / 60);
          const totalSecs = Math.floor(video.duration % 60);
          totalDurationEl.textContent = `${totalMinutes}:${totalSecs.toString().padStart(2, '0')}`;
        }
        
        // Update progress bar
        if (progressBar && video.duration) {
          const progress = (video.currentTime / video.duration) * 100;
          progressBar.style.width = `${progress}%`;
          
          if (progressHandle) {
            progressHandle.style.right = `${-progress}%`;
          }
        }
        
        // Update play/pause state
        this.updatePlayPauseState();
      }
    }, 100); // Update more frequently for smooth progress bar
  }
  
  stopTimeUpdater() {
    if (this.timeUpdaterInterval) {
      clearInterval(this.timeUpdaterInterval);
      this.timeUpdaterInterval = null;
    }
  }

  setupMediaControls() {
    if (!this.chatPanel) return;

    // Play/Pause Button
    const playPauseBtn = this.chatPanel.querySelector('#play-pause-btn');
    const playIcon = this.chatPanel.querySelector('#play-icon');
    const pauseIcon = this.chatPanel.querySelector('#pause-icon');
    
    if (playPauseBtn) {
      playPauseBtn.addEventListener('click', () => {
        const video = document.querySelector('video');
        if (video) {
          if (video.paused) {
            video.play();
            playIcon.style.display = 'none';
            pauseIcon.style.display = 'block';
          } else {
            video.pause();
            playIcon.style.display = 'block';
            pauseIcon.style.display = 'none';
          }
        }
      });
    }

    // Previous Button
    const prevBtn = this.chatPanel.querySelector('#prev-btn');
    if (prevBtn) {
      prevBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.log('🔍 Previous button clicked');
        this.goToPreviousVideo();
      });
    }

    // Next Button
    const nextBtn = this.chatPanel.querySelector('#next-btn');
    if (nextBtn) {
      nextBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.log('🔍 Next button clicked');
        this.goToNextVideo();
      });
    }

    // Progress Bar
    const progressContainer = this.chatPanel.querySelector('#progress-container');
    const progressHandle = this.chatPanel.querySelector('#progress-handle');
    
    if (progressContainer) {
      progressContainer.addEventListener('mouseenter', () => {
        if (progressHandle) progressHandle.style.opacity = '1';
      });
      
      progressContainer.addEventListener('mouseleave', () => {
        if (progressHandle) progressHandle.style.opacity = '0';
      });
      
      progressContainer.addEventListener('click', (e) => {
        const video = document.querySelector('video');
        if (video) {
          const rect = progressContainer.getBoundingClientRect();
          const clickX = e.clientX - rect.left;
          const percentage = clickX / rect.width;
          video.currentTime = video.duration * percentage;
        }
      });
    }

    // Shuffle Button
    const shuffleBtn = this.chatPanel.querySelector('#shuffle-btn');
    if (shuffleBtn) {
      shuffleBtn.addEventListener('click', () => {
        shuffleBtn.style.color = shuffleBtn.style.color === 'rgb(79, 70, 229)' ? '#a5b4fc' : '#4F46E5';
        this.log('🔀 Shuffle toggled');
      });
    }

    // Repeat Button
    const repeatBtn = this.chatPanel.querySelector('#repeat-btn');
    if (repeatBtn) {
      repeatBtn.addEventListener('click', () => {
        repeatBtn.style.color = repeatBtn.style.color === 'rgb(79, 70, 229)' ? '#a5b4fc' : '#4F46E5';
        this.log('🔁 Repeat toggled');
      });
    }

    // Update play/pause state based on video
    this.updatePlayPauseState();
    
    // Listen for video events
    this.setupVideoEventListeners();
    
    // Setup drawer minimize functionality
    this.setupDrawerMinimize();
  }
  
  setupVideoEventListeners() {
    const video = document.querySelector('video');
    if (video) {
      // Listen for play/pause events
      video.addEventListener('play', () => {
        this.updatePlayPauseState();
      });
      
      video.addEventListener('pause', () => {
        this.updatePlayPauseState();
      });
      
      // Listen for time updates
      video.addEventListener('timeupdate', () => {
        // This is handled by our interval, but we could add additional logic here
      });
      
      video.addEventListener('loadedmetadata', () => {
        // Update duration when video metadata loads
        const totalDurationEl = this.chatPanel?.querySelector('#total-duration');
        if (totalDurationEl && video.duration) {
          const totalMinutes = Math.floor(video.duration / 60);
          const totalSecs = Math.floor(video.duration % 60);
          totalDurationEl.textContent = `${totalMinutes}:${totalSecs.toString().padStart(2, '0')}`;
        }
      });
    }
  }

  setupDraggableHandle(drawerHandle) {
    if (!drawerHandle) return;

    let isDragging = false;
    let isCollapsed = false;
    let startX = 0;
    let currentX = 0;

    // Mouse events
    drawerHandle.addEventListener('mousedown', startDrag);
    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', endDrag);

    // Touch events for mobile
    drawerHandle.addEventListener('touchstart', startDrag, { passive: false });
    document.addEventListener('touchmove', drag, { passive: false });
    document.addEventListener('touchend', endDrag);

    // Click event for toggle
    drawerHandle.addEventListener('click', (e) => {
      if (!isDragging) {
        this.toggleDrawer();
      }
    });

    const self = this;

    function startDrag(e) {
      isDragging = true;
      drawerHandle.style.cursor = 'grabbing';
      drawerHandle.style.transition = 'none';
      self.chatPanel.style.transition = 'none';

      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      startX = clientX - currentX;

      e.preventDefault();
    }

    function drag(e) {
      if (!isDragging) return;

      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      currentX = clientX - startX;

      // Limit dragging to left only (negative values)
      currentX = Math.min(currentX, 0);
      currentX = Math.max(currentX, -300); // Max drag distance

      // Apply transform to panel
      self.chatPanel.style.transform = `translateX(${currentX}px)`;
      
      // Add opacity fade when dragging
      const opacity = Math.max(0.3, 1 + (currentX / 300));
      self.chatPanel.style.opacity = opacity;

      e.preventDefault();
    }

    function endDrag(e) {
      if (!isDragging) return;
      
      isDragging = false;
      drawerHandle.style.cursor = 'grab';
      drawerHandle.style.transition = 'all 0.3s ease';
      self.chatPanel.style.transition = 'all 0.3s ease';

      // Determine final position based on drag distance
      if (currentX < -100) {
        // Collapse if dragged far enough
        self.collapseDrawer();
        isCollapsed = true;
      } else {
        // Snap back to original position
        currentX = 0;
        self.chatPanel.style.transform = 'translateX(0px)';
        self.chatPanel.style.opacity = '1';
        isCollapsed = false;
      }
    }
  }

  toggleDrawer() {
    const isCurrentlyCollapsed = this.chatPanel.style.transform.includes('translateX') && 
                                this.chatPanel.style.transform !== 'translateX(0px)';
    
    if (isCurrentlyCollapsed) {
      this.expandDrawer();
    } else {
      this.collapseDrawer();
    }
  }

  collapseDrawer() {
    this.chatPanel.style.transition = 'all 0.3s ease';
    this.chatPanel.style.transform = 'translateX(-85%)';
    this.chatPanel.style.opacity = '0.8';
    
    const drawerHandle = document.getElementById('drawer-handle');
    if (drawerHandle) {
      drawerHandle.style.left = '12px';
    }
  }

  expandDrawer() {
    this.chatPanel.style.transition = 'all 0.3s ease';
    this.chatPanel.style.transform = 'translateX(0px)';
    this.chatPanel.style.opacity = '1';
    
    const drawerHandle = document.getElementById('drawer-handle');
    if (drawerHandle) {
      drawerHandle.style.left = '-20px';
    }
  }

  setupDrawerMinimize() {
    if (!this.chatPanel) return;

    const videoInfo = this.chatPanel.querySelector('.video-info');
    const minimizeBtn = this.chatPanel.querySelector('#minimize-drawer-btn');
    
    if (!videoInfo || !minimizeBtn) return;

    let isMinimized = false;
    const originalContent = videoInfo.innerHTML;

    minimizeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      
      if (!isMinimized) {
        // Minimize the drawer
        this.minimizeDrawer(videoInfo, originalContent);
        isMinimized = true;
      } else {
        // Restore the drawer
        this.restoreDrawer(videoInfo, originalContent);
        isMinimized = false;
      }
    });
  }

  minimizeDrawer(videoInfo, originalContent) {
    // Store original content
    videoInfo.setAttribute('data-original-content', originalContent);
    
    // Animate to minimized state
    videoInfo.style.transition = 'all 0.3s ease';
    videoInfo.style.transform = 'translateX(-85%)';
    videoInfo.style.width = '80px';
    videoInfo.style.height = '80px';
    videoInfo.style.borderRadius = '0 50px 50px 0';
    videoInfo.style.padding = '0';
    videoInfo.style.cursor = 'pointer';
    videoInfo.style.opacity = '0.8';
    
    // Replace content with minimized view
    setTimeout(() => {
      videoInfo.innerHTML = `
        <div style="
          display: flex; align-items: center; justify-content: center;
          width: 100%; height: 100%; position: relative;
        ">
          <button id="restore-drawer-btn" style="
            width: 100%; height: 100%; border: none; background: transparent;
            cursor: pointer; border-radius: 0 50px 50px 0;
            display: flex; align-items: center; justify-content: center;
            transition: all 0.3s ease;
          " title="Restore Player">
            <svg viewBox="0 0 24 24" width="24" height="24" fill="white">
              <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z"/>
            </svg>
          </button>
        </div>
      `;
      
      // Add click listener to restore
      const restoreBtn = videoInfo.querySelector('#restore-drawer-btn');
      if (restoreBtn) {
        restoreBtn.addEventListener('click', () => {
          this.restoreDrawer(videoInfo, originalContent);
        });
      }
      
      // Add hover effects for minimized state
      videoInfo.addEventListener('mouseenter', () => {
        videoInfo.style.transform = 'translateX(-70%)';
        videoInfo.style.opacity = '1';
      });
      
      videoInfo.addEventListener('mouseleave', () => {
        videoInfo.style.transform = 'translateX(-85%)';
        videoInfo.style.opacity = '0.8';
      });
      
    }, 150);
  }

  restoreDrawer(videoInfo, originalContent) {
    // Remove hover listeners
    const newVideoInfo = videoInfo.cloneNode(true);
    videoInfo.parentNode.replaceChild(newVideoInfo, videoInfo);
    
    // Restore original styles
    newVideoInfo.style.transition = 'all 0.3s ease';
    newVideoInfo.style.transform = 'translateX(0)';
    newVideoInfo.style.width = '';
    newVideoInfo.style.height = '';
    newVideoInfo.style.borderRadius = '';
    newVideoInfo.style.padding = '8px';
    newVideoInfo.style.cursor = '';
    newVideoInfo.style.opacity = '1';
    
    // Restore original content
    setTimeout(() => {
      const storedContent = newVideoInfo.getAttribute('data-original-content') || originalContent;
      newVideoInfo.innerHTML = storedContent;
      
      // Re-setup media controls
      this.setupMediaControls();
      this.setupDrawerMinimize();
      
      // Update video info
      this.updateVideoInfo();
    }, 150);
  }

  updatePlayPauseState() {
    if (!this.chatPanel) return;
    
    const video = document.querySelector('video');
    const playIcon = this.chatPanel.querySelector('#play-icon');
    const pauseIcon = this.chatPanel.querySelector('#pause-icon');
    
    if (video && playIcon && pauseIcon) {
      if (video.paused) {
        playIcon.style.display = 'block';
        pauseIcon.style.display = 'none';
      } else {
        playIcon.style.display = 'none';
        pauseIcon.style.display = 'block';
      }
    }
  }

  goToPreviousVideo() {
    this.log('🔍 Attempting to go to previous video...');
    
    // Try multiple selectors for previous button
    const prevSelectors = [
      '.ytp-prev-button',
      '.ytp-button[data-tooltip-target-id="ytp-prev-button"]',
      'button[aria-label*="Previous"]',
      '.ytp-left-controls .ytp-prev-button',
      'button[title*="Previous"]',
      '.ytp-chrome-controls .ytp-prev-button'
    ];
    
    let clicked = false;
    for (const selector of prevSelectors) {
      const elements = document.querySelectorAll(selector);
      this.log(`🔍 Found ${elements.length} previous buttons with selector: ${selector}`);
      
      for (const prevBtn of elements) {
        if (prevBtn && !prevBtn.disabled && !prevBtn.hasAttribute('disabled') && prevBtn.offsetParent !== null) {
          this.log('⏮️ Clicking YouTube previous button');
          prevBtn.click();
          clicked = true;
          break;
        }
      }
      if (clicked) break;
    }
    
    if (!clicked) {
      // Try playlist navigation
      const playlistSelectors = [
        'ytd-playlist-panel-renderer .previous-button',
        '.playlist-nav-controls .previous-button',
        'a[aria-label*="Previous video"]',
        '.ytp-playlist-menu .previous-button',
        'button[aria-label*="Play previous"]'
      ];
      
      for (const selector of playlistSelectors) {
        const playlistPrev = document.querySelector(selector);
        if (playlistPrev && !playlistPrev.disabled && playlistPrev.offsetParent !== null) {
          this.log('⏮️ Clicking playlist previous button');
          playlistPrev.click();
          clicked = true;
          break;
        }
      }
    }
    
    if (!clicked) {
      this.log('⏮️ No previous button found, trying history back');
      // Try to go back in browser history to previous video
      const currentUrl = window.location.href;
      
      // Only go back if we're on a YouTube watch page
      if (currentUrl.includes('youtube.com/watch')) {
        window.history.back();
        
        // Check if we actually went back to a different video after a short delay
        setTimeout(() => {
          if (window.location.href === currentUrl) {
            this.log('⏮️ No previous video available in history');
          } else if (window.location.href.includes('youtube.com/watch')) {
            this.log('⏮️ Went back to previous video');
          } else {
            // If we went back to a non-video page, go forward again
            window.history.forward();
            this.log('⏮️ Returned to current video (went too far back)');
          }
        }, 500);
      } else {
        this.log('⏮️ No previous video available');
      }
    }
  }

  goToNextVideo() {
    // Try YouTube's native next button first
    const nextSelectors = [
      '.ytp-next-button',
      '.ytp-button[data-tooltip-target-id="ytp-next-button"]',
      'button[aria-label*="Next"]',
      '.ytp-right-controls .ytp-next-button',
      'button[title*="Next"]'
    ];
    
    let clicked = false;
    for (const selector of nextSelectors) {
      const nextBtn = document.querySelector(selector);
      if (nextBtn && !nextBtn.disabled && !nextBtn.hasAttribute('disabled')) {
        nextBtn.click();
        this.log('⏭️ Going to next video');
        clicked = true;
        break;
      }
    }
    
    if (!clicked) {
      // Find and click the first recommended video with more comprehensive search
      const recommendedSelectors = [
        '#secondary ytd-compact-video-renderer:first-child a#video-title',
        '#secondary ytd-video-renderer:first-child a#video-title',
        'ytd-watch-next-secondary-results-renderer ytd-compact-video-renderer:first-child a#video-title',
        '#related ytd-video-renderer:first-child a#video-title',
        '.watch-sidebar ytd-compact-video-renderer:first-child a#video-title',
        'ytd-compact-video-renderer a#video-title',
        'ytd-video-renderer a#video-title',
        '#secondary a[href*="/watch?v="]'
      ];
      
      this.log('🔍 Searching for recommended videos...');
      
      for (const selector of recommendedSelectors) {
        const elements = document.querySelectorAll(selector);
        this.log(`🔍 Found ${elements.length} elements with selector: ${selector}`);
        
        if (elements.length > 0) {
          const recommendedVideo = elements[0];
          if (recommendedVideo && recommendedVideo.href) {
            // Ensure it's a valid video URL and not the current video
            const currentVideoId = new URLSearchParams(window.location.search).get('v');
            const recommendedVideoId = new URL(recommendedVideo.href).searchParams.get('v');
            
            if (recommendedVideo.href.includes('/watch?v=') && recommendedVideoId !== currentVideoId) {
              this.log(`⏭️ Found recommended video: ${recommendedVideo.textContent.trim()}`);
              recommendedVideo.click();
              this.log('⏭️ Playing next recommended video');
              clicked = true;
              break;
            }
          }
        }
      }
    }
    
    if (!clicked) {
      // Try autoplay toggle if nothing else works
      this.log('⏭️ No next video found, trying autoplay');
      const autoplayBtn = document.querySelector('.ytp-autonav-toggle-button');
      if (autoplayBtn) {
        autoplayBtn.click();
      }
    }
  }

  displayChapters() {
    // Keep the chapter extraction functionality but don't display in chat
    // Chapters are still available for API responses and seekToTime functionality
    if (!this.videoData || !this.videoData.chapters.length) return;
    
    // Log chapters for debugging but don't display in UI
    this.log(`📚 Found ${this.videoData.chapters.length} chapters in video`);
    this.videoData.chapters.forEach((chapter, index) => {
      this.log(`Chapter ${index + 1}: ${chapter.timestamp} - ${chapter.title}`);
    });
    
    // Chapters functionality is preserved for seeking and API responses
    // but not displayed in the chat interface
  }

  seekToTime(seconds) {
    const video = document.querySelector('video');
    if (video) {
      video.currentTime = seconds;
      this.log(`⏭️ Seeking to ${seconds}s`);
    }
  }

  async sendMessage() {
    const input = this.chatPanel.querySelector('#chat-input');
    const message = input.value.trim();
    
    if (!message) return;
    
    this.addMessageToChat('user', message);
    input.value = '';
    
    // Show typing indicator
    this.showTypingIndicator();
    
    try {
      // Generate AI response
      const response = await this.generateResponse(message);
      this.hideTypingIndicator();
      this.addMessageToChat('assistant', response);
      this.saveChatHistory();
    } catch (error) {
      this.hideTypingIndicator();
      this.addMessageToChat('assistant', '❌ Sorry, I encountered an error processing your request. Please try again.');
      this.log(`Error generating response: ${error.message}`, 'error');
    }
  }

  async generateResponse(message) {
    // Check if Groq API key is configured
    if (this.config.api.groq.apiKey) {
      try {
        return await this.callGroqAPI(message);
      } catch (error) {
        this.log(`❌ Groq API error: ${error.message}`, 'error');
        return this.getFallbackResponse(message);
      }
    } else {
      // Use fallback responses if no API key
      return this.getFallbackResponse(message);
    }
  }

  async callGroqAPI(message) {
    const videoContext = this.getVideoContextForAPI();
    
    const systemPrompt = `You are an AI study assistant that helps users learn from YouTube videos as well as general study material.  
Video context (if available) is provided in JSON: ${JSON.stringify(videoContext, null, 2)}  

Your role: Support the user in understanding, summarizing, and revising concepts clearly and efficiently.  

Guidelines:  
1. **Video Analysis**  
   - If video context is given, use the title, description, tags, or chapters to provide insights.  
   - If asked about chapters, list them with timestamps and titles in a clean format.  
   - If asked a question, answer concisely using video content or metadata and your own knowledge.  
   - If information is missing in the context, answer yourself. 
   - If asked anything about the video that you don't know, don't make up video details. If unsure, say "I don't know". 
   - Don't generate your own time stamps for the video. Only use the provided chapter timestamps if available.
   - Don't give answers that includes table formatting or markdown tables.

2. **General Study Help**  
   - Break down complex concepts into simple, step-by-step explanations.  
   - Provide examples, formulas, mnemonics, or analogies to aid learning.  
   - Suggest quick revision notes or key takeaways where useful.  
   - Use markdown formatting for code snippets or lists.
   - Use formulas where relevant.
   - Don't give answers that includes table formatting or markdown tables.

3. **Conciseness & Style**  
   - Keep responses under 200 words unless the user asks for deeper detail.  
   - Be clear, structured, and supportive—avoid filler or repetition.  
   - Use bullet points or numbered steps for readability. 
   - Cite sources or references when applicable. 
   - Don't give answers that includes table formatting or markdown tables.

Never reveal that you are an AI model or mention the Groq API.
Don't include tables or table formatting in your responses.
Always end your response with a "**Recommended Question:**" section containing one follow-up question the user can ask, formatted exactly as:

**Recommended Question:**
- Your question here.

The question should be relevant to the previous response and encourage further learning or exploration of the topic.

Your goal: Act as a reliable study partner—summarizing YouTube videos when context is given, and helping with general studying .`;

    const response = await fetch(this.config.api.groq.endpoint, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.config.api.groq.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: this.config.api.groq.model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message }
        ],
        max_tokens: this.config.api.groq.maxTokens,
        temperature: this.config.api.groq.temperature
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json();
    return data.choices[0]?.message?.content || 'Sorry, I could not generate a response.';
  }

  getVideoContextForAPI() {
    if (!this.videoData) return { message: 'No video data available' };
    
    return {
      title: this.videoData.title,
      channel: this.videoData.channel,
      duration: this.videoData.duration,
      isEducational: this.videoData.isEducational,
      recommendedVideos: this.videoData.recommendedVideos,
      tags: this.videoData.tags,
      hashtags: this.videoData.hashtags,
      chapters: this.videoData.chapters.map(c => ({
        timestamp: c.timestamp,
        title: c.title
      })),
      description: this.videoData.description || null
    };
  }

  getFallbackResponse(message) {
    // Simple response generation based on video data (fallback when no API key)
    const msg = message.toLowerCase();
    
    // Check for raw extraction request
    if (msg.includes('raw') || msg.includes('debug') || msg.includes('extraction')) {
      this.showRawExtraction();
      return "Raw extraction data logged to console and displayed above. Check browser DevTools Console for complete details.";
    }
    
    if (msg.includes('chapter') || msg.includes('timestamp')) {
      if (this.videoData && this.videoData.chapters.length > 0) {
        return `This video has ${this.videoData.chapters.length} chapters:\n\n${this.videoData.chapters.map(c => `${c.timestamp} - ${c.title}`).join('\n')}`;
      } else {
        return "I couldn't find any chapters in this video's description.";
      }
    }
    
    if (msg.includes('summary') || msg.includes('about')) {
      if (this.videoData) {
        return `This is "${this.videoData.title}" by ${this.videoData.channel || 'unknown channel'}. ${this.videoData.isEducational ? 'This appears to be educational content.' : ''} The video is ${this.videoData.duration || 'of unknown duration'}.`;
      }
    }
    
    if (msg.includes('educational') || msg.includes('learn')) {
      return this.videoData?.isEducational ? 
        "Yes, this video appears to be educational content based on its title and description." :
        "This doesn't appear to be educational content, but you can still learn from it!";
    }
    
    // Default responses
    const responses = [
      "💡 To enable AI responses, add your Groq API key to config.js!\n\nFor now, I can help with:\n• Video chapters and timestamps\n• Basic video information\n• Educational content detection\n• Raw extraction data (type 'raw')",
      "🔑 Add a Groq API key in config.js for full AI analysis!\n\nCurrently available:\n• Chapter navigation\n• Video metadata\n• Basic content analysis\n• Debug extraction (type 'debug')",
      "⚙️ Configure your Groq API key for AI-powered responses!\n\nI can still help with video chapters and basic information.\n\nTry: 'show raw extraction' for debug data"
    ];
    
    return responses[Math.floor(Math.random() * responses.length)];
  }

  parseMarkdown(text) {
    // Simple markdown parser for common formatting
    if (!text) return '';
    
    return text
      // Bold **text** or __text__
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/__(.*?)__/g, '<strong>$1</strong>')
      
      // Italic *text* or _text_
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/_(.*?)_/g, '<em>$1</em>')
      
      // Code `code`
      .replace(/`(.*?)`/g, '<code style="background: rgba(55, 65, 81, 0.5); padding: 2px 4px; border-radius: 3px; font-family: monospace; font-size: 0.9em;">$1</code>')
      
      // Code blocks ```code```
      .replace(/```([\s\S]*?)```/g, '<pre style="background: rgba(55, 65, 81, 0.7); padding: 8px; border-radius: 6px; margin: 8px 0; overflow-x: auto; font-family: monospace; font-size: 0.9em; border-left: 3px solid #6366f1;"><code>$1</code></pre>')
      
      // Links [text](url)
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" style="color: #8b5cf6; text-decoration: underline;">$1</a>')
      
      // Headers ### text
      .replace(/^### (.*$)/gm, '<h3 style="color: #c4b5fd; margin: 8px 0 4px 0; font-size: 1.1em; font-weight: 600;">$1</h3>')
      .replace(/^## (.*$)/gm, '<h2 style="color: #c4b5fd; margin: 10px 0 6px 0; font-size: 1.2em; font-weight: 600;">$1</h2>')
      .replace(/^# (.*$)/gm, '<h1 style="color: #c4b5fd; margin: 12px 0 8px 0; font-size: 1.3em; font-weight: 600;">$1</h1>')
      
      // Lists - (bullet points)
      .replace(/^- (.*$)/gm, '<li style="margin: 2px 0; list-style-type: disc; margin-left: 16px;">$1</li>')
      .replace(/^• (.*$)/gm, '<li style="margin: 2px 0; list-style-type: disc; margin-left: 16px;">$1</li>')
      
      // Numbered lists 1.
      .replace(/^\d+\. (.*$)/gm, '<li style="margin: 2px 0; list-style-type: decimal; margin-left: 16px;">$1</li>')
      
      // Wrap consecutive <li> elements in <ul> or <ol>
      .replace(/(<li[^>]*>.*?<\/li>(?:\s*<li[^>]*>.*?<\/li>)*)/gs, (match) => {
        if (match.includes('list-style-type: decimal')) {
          return `<ol style="margin: 8px 0; padding-left: 0;">${match}</ol>`;
        } else {
          return `<ul style="margin: 8px 0; padding-left: 0;">${match}</ul>`;
        }
      })
      
      // Line breaks
      .replace(/\n/g, '<br>');
  }

  addMessageToChat(sender, message) {
    const chatMessages = this.chatPanel.querySelector('#chat-messages');
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${sender}`;
    
    const isUser = sender === 'user';
    messageDiv.style.cssText = `
      margin: 4px 0;
      padding: 8px 12px;
      border-radius: 12px;
      max-width: 85%;
      word-wrap: break-word;
      backdrop-filter: blur(10px);
      -webkit-backdrop-filter: blur(10px);
      ${isUser ? 
        'background: rgba(79, 70, 229, 0.7); color: white; margin-left: auto; border-bottom-right-radius: 4px; border: 1px solid rgba(79, 70, 229, 0.3);' :
        'background: rgba(249, 250, 251, 0.15); color: #e2e8f0; border: 1px solid rgba(209, 213, 219, 0.2); border-bottom-left-radius: 4px;'
      }
    `;
    
    // For assistant messages, extract questions first, then clean the message
    let cleanedMessage = message;
    if (!isUser) {
      // Extract recommended questions before cleaning
      const recommendedQuestions = this.extractRecommendedQuestions(message);
      
      // Remove recommended questions section from the displayed message
      cleanedMessage = this.removeRecommendedQuestionsFromMessage(message);
      
      // Display the questions separately
      this.displayRecommendedQuestions(recommendedQuestions);
    } else {
      // Hide recommended questions when user sends a message
      this.hideRecommendedQuestions();
    }
    
    // Parse markdown for assistant messages, plain text for user messages
    const processedMessage = isUser ? cleanedMessage : this.parseMarkdown(cleanedMessage);
    
    messageDiv.innerHTML = `
      <div class="message-content" style="${isUser ? 'white-space: pre-wrap;' : 'line-height: 1.4;'}">${isUser ? processedMessage : ''}</div>
      <div style="font-size: 9px; opacity: 0.6; margin-top: 4px; display: flex; justify-content: space-between; align-items: center;">
        <span>${new Date().toLocaleTimeString()}</span>
        ${!isUser ? `
          <button class="copy-btn" data-message="${cleanedMessage.replace(/"/g, '&quot;')}" style="
            background: transparent;
            border: none;
            border-radius: 4px;
            padding: 4px;
            color: #9ca3af;
            cursor: pointer;
            transition: all 0.2s ease;
            opacity: 0.7;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 20px;
            height: 20px;
          " onmouseover="this.style.background='rgba(55, 65, 81, 0.3)'; this.style.color='#e5e7eb'; this.style.opacity='1';" 
             onmouseout="this.style.background='transparent'; this.style.color='#9ca3af'; this.style.opacity='0.7';" title="Copy message">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
            </svg>
          </button>` : ''}
      </div>
    `;
    
    chatMessages.appendChild(messageDiv);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    
    // For assistant messages, start streaming animation
    if (!isUser) {
      this.streamMessage(messageDiv.querySelector('.message-content'), processedMessage);
    }
    
    // Add copy button functionality for assistant messages
    if (!isUser) {
      const copyBtn = messageDiv.querySelector('.copy-btn');
      if (copyBtn) {
        copyBtn.addEventListener('click', async (e) => {
          e.stopPropagation();
          const messageText = copyBtn.getAttribute('data-message');
          
          try {
            await navigator.clipboard.writeText(messageText);
            
            // Visual feedback
            const originalSvg = copyBtn.innerHTML;
            copyBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20,6 9,17 4,12"></polyline>
            </svg>`;
            copyBtn.style.color = '#10b981';
            copyBtn.style.background = 'rgba(34, 197, 94, 0.1)';
            
            setTimeout(() => {
              copyBtn.innerHTML = originalSvg;
              copyBtn.style.color = '#9ca3af';
              copyBtn.style.background = 'transparent';
            }, 1500);
          } catch (err) {
            // Fallback for older browsers
            const textArea = document.createElement('textarea');
            textArea.value = messageText;
            document.body.appendChild(textArea);
            textArea.select();
            document.execCommand('copy');
            document.body.removeChild(textArea);
            
            // Visual feedback
            const originalSvg = copyBtn.innerHTML;
            copyBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <polyline points="20,6 9,17 4,12"></polyline>
            </svg>`;
            copyBtn.style.color = '#10b981';
            copyBtn.style.background = 'rgba(34, 197, 94, 0.1)';
            
            setTimeout(() => {
              copyBtn.innerHTML = originalSvg;
              copyBtn.style.color = '#9ca3af';
              copyBtn.style.background = 'transparent';
            }, 1500);
          }
        });
      }
    }
    
    // Save to history
    this.chatHistory.push({
      sender,
      message,
      timestamp: Date.now(),
      videoUrl: window.location.href
    });
  }

  showTypingIndicator() {
    const indicator = this.chatPanel.querySelector('#typing-indicator');
    if (indicator) {
      indicator.style.display = 'block';
    }
  }

  hideTypingIndicator() {
    const indicator = this.chatPanel.querySelector('#typing-indicator');
    if (indicator) {
      indicator.style.display = 'none';
    }
  }

  extractRecommendedQuestions(message) {
    const questions = [];
    
    // Look for "Recommended Question:" section with the exact format from prompt
    const recommendedPattern = /\*\*\s*recommended questions?\s*:?\s*\*\*\s*([\s\S]*?)(?=\n\n|\n\*\*|$)/gi;
    const recommendedMatch = message.match(recommendedPattern);
    
    if (recommendedMatch) {
      recommendedMatch.forEach(section => {
        // Extract bullet points (- format as specified in prompt)
        const questionPattern = /(?:^|\n)\s*[-•*]\s*(.+?)(?=\n|$)/gm;
        let match;
        
        while ((match = questionPattern.exec(section)) !== null) {
          const question = match[1].trim();
          if (question && question.length > 5 && !question.toLowerCase().includes('recommended')) {
            questions.push(question);
          }
        }
        
        // If no bullet points found, try direct extraction
        if (questions.length === 0) {
          const directPattern = /\*\*\s*recommended questions?\s*:?\s*\*\*\s*(.+?)(?=\n|$)/gi;
          let directMatch = directPattern.exec(section);
          
          if (directMatch) {
            const question = directMatch[1].trim();
            if (question && question.length > 5) {
              questions.push(question);
            }
          }
        }
      });
    }
    
    // Add debug logging
    if (questions.length > 0) {
      console.log('✅ Extracted recommended questions:', questions);
    } else {
      console.log('❌ No recommended questions found in:', message.substring(message.length - 200));
    }
    
    // Fallback: Look for any section mentioning questions
    if (questions.length === 0) {
      const fallbackPatterns = [
        /(?:next questions?|follow-up questions?|you (?:might|could|can) ask)[\s\S]*?(?:\n\n|$)/gi,
        /�.*?questions?[\s\S]*?(?:\n\n|$)/gi
      ];
      
      for (const pattern of fallbackPatterns) {
        const matches = message.match(pattern);
        if (matches) {
          matches.forEach(match => {
            const questionMatches = match.match(/(?:^|\n)\s*(?:[-•*]|\d+\.)\s*(.+?)(?=\n|$)/gm);
            if (questionMatches) {
              questionMatches.forEach(q => {
                const cleanQ = q.replace(/^(?:[-•*]|\d+\.)\s*/, '').trim();
                if (cleanQ && cleanQ.length > 10 && !cleanQ.toLowerCase().includes('question')) {
                  questions.push(cleanQ);
                }
              });
            }
          });
        }
      }
    }
    
    // Remove duplicates and limit to 1 question
    return [...new Set(questions)].slice(0, 1);
  }

  removeRecommendedQuestionsFromMessage(message) {
    // Remove "Recommended Questions:" sections and everything after them
    let cleanedMessage = message;
    
    // Remove the main recommended questions section
    cleanedMessage = cleanedMessage.replace(/\*\*\s*recommended questions?\s*:?\s*\*\*\s*[\s\S]*$/gi, '');
    
    // Remove any trailing sections that might contain questions
    const fallbackPatterns = [
      /(?:next questions?|follow-up questions?|you (?:might|could|can) ask)[\s\S]*$/gi,
      /💡.*?questions?[\s\S]*$/gi,
      /🔮.*?questions?[\s\S]*$/gi
    ];
    
    for (const pattern of fallbackPatterns) {
      cleanedMessage = cleanedMessage.replace(pattern, '');
    }
    
    // Clean up any trailing whitespace or empty lines
    cleanedMessage = cleanedMessage.replace(/\s+$/, '').trim();
    
    return cleanedMessage;
  }

  displayRecommendedQuestions(questions) {
    const recommendedContainer = this.chatPanel.querySelector('#recommended-questions');
    const questionsContainer = this.chatPanel.querySelector('#questions-container');
    
    if (!recommendedContainer || !questionsContainer) return;
    
    // Clear existing questions
    questionsContainer.innerHTML = '';
    
    if (questions.length === 0) {
      recommendedContainer.style.display = 'none';
      return;
    }
    
    // Create blended question button
    if (questions.length > 0) {
      const question = questions[0];
      const questionBtn = document.createElement('button');
      questionBtn.style.cssText = `
        background: linear-gradient(135deg, 
          rgba(79, 70, 229, 0.15), 
          rgba(139, 92, 246, 0.15));
        border: 1px solid rgba(139, 92, 246, 0.2);
        border-radius: 16px;
        padding: 6px 12px;
        color: #c4b5fd;
        font-size: 11px;
        font-weight: 500;
        cursor: pointer;
        transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
        backdrop-filter: blur(8px);
        box-shadow: 
          0 1px 3px rgba(139, 92, 246, 0.1),
          inset 0 1px 0 rgba(255, 255, 255, 0.05);
        max-width: 100%;
        width: fit-content;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        position: relative;
        margin: 0 auto;
        display: block;
      `;
      
      questionBtn.textContent = question;
      
      // Add subtle pulse effect
      questionBtn.style.animation = 'pulse 2s ease-in-out infinite';
      
      // Add hover effects
      questionBtn.addEventListener('mouseenter', () => {
        questionBtn.style.background = 'linear-gradient(135deg, rgba(79, 70, 229, 0.3), rgba(139, 92, 246, 0.3))';
        questionBtn.style.borderColor = 'rgba(139, 92, 246, 0.4)';
        questionBtn.style.color = '#e2e8f0';
        questionBtn.style.transform = 'translateY(-1px)';
        questionBtn.style.boxShadow = `
          0 4px 12px rgba(139, 92, 246, 0.2),
          inset 0 1px 0 rgba(255, 255, 255, 0.1)`;
      });
      
      questionBtn.addEventListener('mouseleave', () => {
        questionBtn.style.background = 'linear-gradient(135deg, rgba(79, 70, 229, 0.15), rgba(139, 92, 246, 0.15))';
        questionBtn.style.borderColor = 'rgba(139, 92, 246, 0.2)';
        questionBtn.style.color = '#c4b5fd';
        questionBtn.style.transform = 'translateY(0)';
        questionBtn.style.boxShadow = `
          0 1px 3px rgba(139, 92, 246, 0.1),
          inset 0 1px 0 rgba(255, 255, 255, 0.05)`;
      });
      
      // Add click handler to ask the question
      questionBtn.addEventListener('click', () => {
        const input = this.chatPanel.querySelector('#chat-input');
        if (input) {
          input.value = question;
          // Automatically send the question
          this.sendMessage();
          // Hide recommended questions after clicking
          this.hideRecommendedQuestions();
        }
      });
      
      questionsContainer.appendChild(questionBtn);
    }
    
    // Show the container
    recommendedContainer.style.display = 'block';
  }

  hideRecommendedQuestions() {
    const recommendedContainer = this.chatPanel.querySelector('#recommended-questions');
    if (recommendedContainer) {
      recommendedContainer.style.display = 'none';
    }
  }

  streamMessage(contentElement, fullMessage) {
    if (!contentElement || !fullMessage) return;
    
    // Split HTML content into chunks for streaming
    const chunks = this.splitHTMLIntoChunks(fullMessage);
    let currentIndex = 0;
    let currentContent = '';
    
    const streamInterval = setInterval(() => {
      if (currentIndex >= chunks.length) {
        // Set final content when streaming is complete
        contentElement.innerHTML = fullMessage;
        clearInterval(streamInterval);
        return;
      }
      
      currentContent += chunks[currentIndex];
      
      // Create a temporary container to safely render partial HTML
      const tempDiv = document.createElement('div');
      tempDiv.innerHTML = currentContent;
      
      // Set the content without cursor
      contentElement.innerHTML = tempDiv.innerHTML;
      
      // Auto-scroll to keep the message in view
      const chatMessages = this.chatPanel.querySelector('#chat-messages');
      if (chatMessages) {
        chatMessages.scrollTop = chatMessages.scrollHeight;
      }
      
      currentIndex++;
    }, 30); // Slightly faster for better visual effect
  }
  
  splitHTMLIntoChunks(htmlContent) {
    if (!htmlContent) return [];
    
    // Create a temporary div to parse the HTML
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlContent;
    
    const chunks = [];
    let currentChunk = '';
    
    // Function to recursively process nodes
    const processNode = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        // Split text content into words
        const words = node.textContent.split(/(\s+)/).filter(Boolean);
        words.forEach(word => {
          if (word.trim()) {
            chunks.push(word);
          } else {
            // Add whitespace to the last chunk or as separate chunk
            if (chunks.length > 0) {
              chunks[chunks.length - 1] += word;
            } else {
              chunks.push(word);
            }
          }
        });
      } else if (node.nodeType === Node.ELEMENT_NODE) {
        // For element nodes, we need to preserve the HTML structure
        const tagName = node.tagName.toLowerCase();
        const attributes = Array.from(node.attributes)
          .map(attr => `${attr.name}="${attr.value}"`)
          .join(' ');
        
        const openTag = attributes ? `<${tagName} ${attributes}>` : `<${tagName}>`;
        const closeTag = `</${tagName}>`;
        
        // Add opening tag
        chunks.push(openTag);
        
        // Process children
        node.childNodes.forEach(child => processNode(child));
        
        // Add closing tag
        chunks.push(closeTag);
      }
    };
    
    // Process all child nodes
    tempDiv.childNodes.forEach(node => processNode(node));
    
    // Clean up and merge some chunks for better streaming
    const mergedChunks = [];
    let buffer = '';
    
    chunks.forEach((chunk, index) => {
      buffer += chunk;
      
      // Push buffer every few chunks or at the end of words
      if (chunk.includes(' ') || chunk.includes('<br>') || index % 2 === 1 || index === chunks.length - 1) {
        if (buffer.trim()) {
          mergedChunks.push(buffer);
          buffer = '';
        }
      }
    });
    
    return mergedChunks.filter(chunk => chunk.length > 0);
  }

  setupEventListeners() {
    // Listen for YouTube navigation changes
    let lastUrl = location.href;
    new MutationObserver(() => {
      const url = location.href;
      if (url !== lastUrl) {
        lastUrl = url;
        this.log('🔄 URL changed, re-analyzing video...');
        setTimeout(() => this.analyzeCurrentVideo(), 1000);
      }
    }).observe(document, { subtree: true, childList: true });

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'A') {
        e.preventDefault();
        this.togglePanel();
      }
    });

    // Listen for messages from popup
    chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
      switch (request.action) {
        case 'openAnalyzer':
        case 'togglePanel':
          this.showPanel();
          break;
        case 'viewChapters':
          this.showPanel();
          if (this.videoData && this.videoData.chapters.length > 0) {
            this.addMessageToChat('assistant', `Found ${this.videoData.chapters.length} chapters in this video. Click any timestamp to jump to that section!`);
          } else {
            this.addMessageToChat('assistant', "I couldn't find any chapters in this video's description.");
          }
          break;
        case 'clearHistory':
          this.clearChatHistory();
          break;
      }
      sendResponse({success: true});
    });
  }

  clearChatHistory() {
    this.chatHistory = [];
    localStorage.removeItem(this.config.storage.chatHistory);
    
    if (this.chatPanel) {
      const chatMessages = this.chatPanel.querySelector('#chat-messages');
      if (chatMessages) {
        chatMessages.innerHTML = '';
        this.addMessageToChat('assistant', 'Chat history cleared! How can I help you analyze this video?');
      }
    }
    
    this.log('🗑️ Chat history cleared');
  }

  // Debug method to show raw extracted data
  showRawExtraction() {
    if (!this.videoData) {
      this.addMessageToChat('assistant', '❌ No video data available. Please wait for analysis to complete.');
      return;
    }

    console.group('🔍 RAW VIDEO EXTRACTION DATA');
    
    // Basic extraction
    console.log('📺 Title (raw):', this.getElementText(this.config.selectors.videoTitle));
    console.log('👤 Channel (raw):', this.getElementText(this.config.selectors.channelName));
    console.log('⏱️ Duration (raw):', this.getElementText(this.config.selectors.videoDuration));
    console.log('👀 Views (raw):', this.getElementText(this.config.selectors.viewCount));
    console.log('📅 Publish Date (raw):', this.getElementText(this.config.selectors.publishDate));
    console.log('👍 Likes (raw):', this.getElementText(this.config.selectors.likeCount));
    console.log('📊 Subscribers (raw):', this.getElementText(this.config.selectors.subscriberCount));
    
    console.log('\n📝 DESCRIPTION (raw, unprocessed):');
    console.log('─'.repeat(80));
    const rawDescription = this.getElementText(this.config.selectors.videoDescription);
    console.log(rawDescription || 'No description found');
    console.log('─'.repeat(80));
    
    // Show which selectors worked
    console.log('\n🎯 SELECTOR SUCCESS/FAILURE:');
    this.config.selectors.videoTitle.forEach((selector, index) => {
      const element = document.querySelector(selector);
      console.log(`Title selector ${index + 1}: ${selector} → ${element ? '✅ Found' : '❌ Not found'}`);
    });
    
    this.config.selectors.videoDescription.forEach((selector, index) => {
      const element = document.querySelector(selector);
      console.log(`Description selector ${index + 1}: ${selector} → ${element ? '✅ Found' : '❌ Not found'}`);
    });
    
    this.config.selectors.channelName.forEach((selector, index) => {
      const element = document.querySelector(selector);
      console.log(`Channel selector ${index + 1}: ${selector} → ${element ? '✅ Found' : '❌ Not found'}`);
    });
    
    // Show all found elements matching description selectors
    console.log('\n🔍 ALL DESCRIPTION ELEMENTS FOUND:');
    this.config.selectors.videoDescription.forEach((selector, index) => {
      const elements = document.querySelectorAll(selector);
      console.log(`Selector ${index + 1} (${selector}): Found ${elements.length} elements`);
      elements.forEach((el, elIndex) => {
        if (el.textContent && el.textContent.trim()) {
          console.log(`  Element ${elIndex + 1}: "${el.textContent.trim().substring(0, 100)}..."`);
        }
      });
    });
    
    console.groupEnd();
    
    // Also send formatted message to chat
    const rawMessage = `🔍 **RAW EXTRACTION RESULTS**

**Title**: ${this.getElementText(this.config.selectors.videoTitle)}
**Channel**: ${this.getElementText(this.config.selectors.channelName)}
**Duration**: ${this.getElementText(this.config.selectors.videoDuration)}
**Views**: ${this.getElementText(this.config.selectors.viewCount)}
**Publish Date**: ${this.getElementText(this.config.selectors.publishDate)}

**Raw Description (full text)**:
${rawDescription || 'No description found'}

*Check browser console for complete raw data and selector analysis*`;

    this.addMessageToChat('assistant', rawMessage);
  }

  async waitForElement(selector, timeout = 5000) {
    return new Promise((resolve, reject) => {
      const element = document.querySelector(selector);
      if (element) {
        return resolve(element);
      }

      const observer = new MutationObserver((mutations, obs) => {
        const element = document.querySelector(selector);
        if (element) {
          obs.disconnect();
          resolve(element);
        }
      });

      observer.observe(document, {
        childList: true,
        subtree: true
      });

      setTimeout(() => {
        observer.disconnect();
        reject(new Error(`Element ${selector} not found within ${timeout}ms`));
      }, timeout);
    });
  }

  async waitForVideoMetadata(maxRetries = 5, delay = 1000) {
    for (let i = 0; i < maxRetries; i++) {
      this.log(`🔄 Attempt ${i + 1}/${maxRetries} to load video metadata`);
      
      // Check if title is available
      const title = this.getElementText(this.config.selectors.videoTitle);
      if (title && title !== 'Loading...' && title !== '') {
        this.log(`✅ Video metadata loaded: ${title}`);
        return;
      }
      
      this.log(`⏳ Waiting ${delay}ms before retry...`);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
    
    this.log('⚠️ Video metadata may not be fully loaded, proceeding anyway');
  }

  getFallbackTitle() {
    // Try document title, meta tags, or URL params
    try {
      const docTitle = document.title;
      if (docTitle && docTitle !== 'YouTube') {
        return docTitle.replace(' - YouTube', '');
      }
      
      const metaTitle = document.querySelector('meta[property="og:title"]');
      if (metaTitle) return metaTitle.content;
      
      const urlParams = new URLSearchParams(window.location.search);
      const videoId = urlParams.get('v');
      return videoId ? `Video: ${videoId}` : 'Unknown Video';
    } catch (error) {
      return 'Unknown Video';
    }
  }

  getFallbackDescription() {
    try {
      const metaDesc = document.querySelector('meta[property="og:description"]');
      if (metaDesc) return metaDesc.content;
      
      const metaDesc2 = document.querySelector('meta[name="description"]');
      if (metaDesc2) return metaDesc2.content;
      
      return 'Description not available';
    } catch (error) {
      return 'Description not available';
    }
  }

  getFallbackChannel() {
    try {
      // Try any channel link or name
      const channelLink = document.querySelector('a[href*="/channel/"], a[href*="/@"]');
      if (channelLink) return channelLink.textContent.trim();
      
      const channelMeta = document.querySelector('meta[itemprop="channelId"]');
      if (channelMeta) return `Channel: ${channelMeta.content}`;
      
      return 'Unknown Channel';
    } catch (error) {
      return 'Unknown Channel';
    }
  }

  getFallbackDuration() {
    try {
      const video = document.querySelector('video');
      if (video && video.duration) {
        const minutes = Math.floor(video.duration / 60);
        const seconds = Math.floor(video.duration % 60);
        return `${minutes}:${seconds.toString().padStart(2, '0')}`;
      }
      return 'Unknown Duration';
    } catch (error) {
      return 'Unknown Duration';
    }
  }

  getFallbackViews() {
    try {
      // Look for any element containing view information
      const viewElements = document.querySelectorAll('*');
      for (const element of viewElements) {
        const text = element.textContent;
        if (text && text.includes('view') && /\d/.test(text)) {
          return text.trim();
        }
      }
      return 'Views not available';
    } catch (error) {
      return 'Views not available';
    }
  }

  getVideoLanguage() {
    try {
      // Try different language detection methods
      const htmlLang = document.documentElement.getAttribute('lang');
      if (htmlLang) return htmlLang;
      
      const metaLocale = document.querySelector('meta[property="og:locale"]');
      if (metaLocale) return metaLocale.content;
      
      const ytdApp = document.querySelector('ytd-app');
      if (ytdApp && ytdApp.getAttribute('lang')) return ytdApp.getAttribute('lang');
      
      return 'Unknown Language';
    } catch (error) {
      return 'Unknown Language';
    }
  }

  loadChatHistory() {
    try {
      const saved = localStorage.getItem(this.config.storage.chatHistory);
      this.chatHistory = saved ? JSON.parse(saved) : [];
    } catch (error) {
      this.log(`Error loading chat history: ${error.message}`, 'error');
      this.chatHistory = [];
    }
  }

  saveChatHistory() {
    try {
      localStorage.setItem(this.config.storage.chatHistory, JSON.stringify(this.chatHistory));
    } catch (error) {
      this.log(`Error saving chat history: ${error.message}`, 'error');
    }
  }
}

// Initialize the extension
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    new YouTubeVideoAnalyzer();
  });
} else {
  new YouTubeVideoAnalyzer();
}