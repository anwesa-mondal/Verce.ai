# YouTube Video Analyzer - AI-Powered Study Assistant

A modern Chrome extension that transforms YouTube into an intelligent learning platform with AI-powered video analysis, interactive chat, and music player-style controls.


## ✨ Features

### � Music Player Interface
- **Modern Design**: Sleek music player-style interface with glass morphism effects
- **Video Controls**: Play/pause, next/previous, progress bar, shuffle, and repeat
- **Real-time Info**: Live video metadata, current time, and progress tracking
- **Minimizable Player**: Compact mode for distraction-free viewing

### 🤖 AI-Powered Chat Assistant
- **Smart Analysis**: AI understands video content, chapters, and metadata
- **Study Helper**: Break down complex concepts, provide summaries, and answer questions
- **Streaming Responses**: ChatGPT-style streaming text for natural conversations
- **Recommended Questions**: AI suggests follow-up questions for deeper learning

### 🎛️ Interactive Controls
- **Draggable Toggle**: Multi-directional dragging with edge snapping
- **Fullscreen Mode**: Expand panel for immersive experience
- **Resizable Panel**: Adjust width with smooth resize handle
- **Keyboard Shortcuts**: `Ctrl+Shift+A` to toggle panel

### 📋 Advanced Features
- **Copy Responses**: One-click copy for AI responses with ChatGPT-style button
- **Chapter Detection**: Automatic video chapter extraction and navigation
- **Chat History**: Persistent conversation history
- **Educational Content Detection**: Identifies learning materials
- **Dark Theme**: Beautiful blue-purple gradient design

## 🚀 Quick Installation

### Method 1: Simple Setup (Recommended)

1. **Download Extension**
   ```bash
   git clone https://github.com/your-username/youtube-video-analyzer.git
   ```
   Or download as ZIP and extract to a folder.

2. **Install in Chrome**
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" (toggle in top-right corner)
   - Click "Load unpacked" button
   - Select the extension folder you downloaded
   - Extension icon will appear in your browser toolbar

3. **Start Using**
   - Visit any YouTube video
   - Look for the floating toggle button on the right side
   - Click it to open the music player interface!

### Method 2: With AI Features (Secure Setup)

4. **Enable AI Chat (Optional)**
   - Get free API key from [console.groq.com](https://console.groq.com/)
   - Copy `env.example.js` to `env.js`
   - Open `env.js` and add your API key:
   ```javascript
   const ENV = {
     GROQ_API_KEY: 'your-actual-api-key-here', // Add your key
     OPENAI_API_KEY: '', // Optional
     DEBUG_MODE: true
   };
   ```
   - Reload extension in Chrome extensions page

5. **🔒 Security Note**
   - The `env.js` file is automatically ignored by git (in `.gitignore`)
   - Your API keys will NOT be committed to version control
   - Never share your `env.js` file or commit it to repositories

**Note**: Extension works perfectly without AI key - you still get music player, chapter navigation, and basic features!

## 🎯 How to Use

### Getting Started
1. **Open YouTube** - Go to any video
2. **Find Toggle Button** - Look for floating button on right side of screen
3. **Open Panel** - Click button or press `Ctrl+Shift+A`
4. **Enjoy!** - Music player interface slides in from the right

### Music Player Controls
- **▶️ Play/Pause**: Control video playback
- **⏮️ Previous**: Go to previous video in playlist/recommendations  
- **⏭️ Next**: Skip to next video
- **🔀 Shuffle**: Toggle shuffle mode
- **🔁 Repeat**: Toggle repeat mode
- **Progress Bar**: Click anywhere to seek to that time

### AI Chat Features
- **Ask Questions**: "What is this video about?"
- **Get Summaries**: "Summarize the main points"
- **Study Help**: "Explain this concept simply"
- **Chapter Info**: "Show me the chapters"
- **Copy Responses**: Click copy button on any AI response

### Advanced Features
- **Drag Toggle**: Drag the floating button to any screen edge
- **Resize Panel**: Drag the left edge to make panel wider/narrower
- **Fullscreen Mode**: Click expand button for full-screen experience
- **Minimize Player**: Collapse to compact music-only mode

## ⚙️ Configuration Options

### Basic Settings (config.js)

```javascript
// Enable/disable AI features
groq: {
  apiKey: '',                    // Add your Groq API key here
  model: 'openai/gpt-oss-120b',   // AI model to use
  maxTokens: 8972               // Response length limit
}



## 🛠️ For Developers

### File Structure
```
├── manifest.json          # Chrome extension manifest
├── content.js            # Main extension logic (3000+ lines)
├── config.js             # Configuration and settings
├── popup.html            # Extension popup interface  
├── popup.js              # Popup functionality
└── icons/                # Extension icons (16px, 48px, 128px)
```

### Key Components
- **YouTubeVideoAnalyzer Class**: Main extension controller
- **Music Player UI**: Interactive video controls with real-time updates
- **AI Chat System**: Groq API integration with streaming responses
- **Drag & Drop**: Multi-directional draggable toggle with edge snapping
- **Responsive Design**: Fullscreen mode and resizable panels

### Customization
You can easily modify:
- **Colors**: Edit gradient values in `content.js`
- **Layout**: Adjust panel sizes and positions
- **Features**: Enable/disable components in `config.js`
- **AI Provider**: Modify API calls to use different services

## 🔧 Troubleshooting

### Common Issues

**Extension not appearing:**
- Make sure you're on a YouTube video page
- Check that extension is enabled in `chrome://extensions/`
- Try refreshing the page

**AI chat not working:**
- Verify API key is correctly added to `config.js`
- Check internet connection
- Look for errors in browser console (F12)

**Controls not responding:**
- Ensure video is fully loaded
- Try a different YouTube video
- Check browser console for JavaScript errors

### Debug Mode
Enable detailed logging by editing `config.js`:
```javascript
debug: true  // Shows detailed logs in browser console
```

## 🤝 Contributing

We welcome contributions! Here's how:

1. **Fork** the repository
2. Create a **feature branch**: `git checkout -b amazing-feature`
3. **Commit** your changes: `git commit -m 'Add amazing feature'`
4. **Push** to branch: `git push origin amazing-feature`  
5. Open a **Pull Request**

### Ideas for Contributions
- [ ] Firefox/Safari support
- [ ] More AI providers (OpenAI, Claude, etc.)
- [ ] Video note-taking features
- [ ] Playlist management
- [ ] Custom themes
- [ ] Mobile responsive improvements

## 📄 License

MIT License - feel free to use this project for personal or commercial purposes!

## 🙏 Acknowledgments

- YouTube for the amazing platform
- Groq for AI API services  
- Chrome Extensions API
- All contributors and users

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/your-username/youtube-video-analyzer/issues)
- **Feature Requests**: [Discussions](https://github.com/your-username/youtube-video-analyzer/discussions)

---

⭐ **Star this repo if it helps you learn better on YouTube!**

*Made with ❤️ for students, educators, and lifelong learners*
- Typing indicators and smooth animations
- Responsive message layout
- Auto-scrolling message container

## Browser Compatibility

- Chrome 88+ (Manifest V3 support)
- Edge 88+ (Manifest V3 support)
- Other Chromium-based browsers

## Development

### Local Development
1. Make changes to the code
2. Go to `chrome://extensions/`
3. Click the refresh icon on the extension card
4. Refresh the YouTube page to see changes

### Debugging
- Enable debug mode in `config.js`: `debug: { enabled: true }`
- Check console logs with prefix "🎥 YT-Analyzer:"
- Use Chrome DevTools to inspect the extension

## Limitations

- Currently works only on YouTube.com
- No real AI integration (placeholder responses)
- Desktop-focused design (mobile support limited)
- Requires manual API key setup for real AI features

## Future Enhancements

- Integration with real AI APIs (OpenAI, Anthropic, etc.)
- Mobile responsiveness improvements
- Support for more video platforms
- Advanced chapter analysis with ML
- Export functionality for video summaries

## License

MIT License - Feel free to modify and distribute.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly on YouTube
5. Submit a pull request

---

**Note**: This extension focuses on minimal, functional design. The chat responses are currently placeholder text. To enable real AI analysis, integrate with your preferred AI API service by updating the `config.js` file and implementing API calls in `content.js`.