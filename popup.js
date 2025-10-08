// Popup script for YouTube Video Analyzer
document.addEventListener('DOMContentLoaded', function() {
  
  // Get current active tab
  chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
    const currentTab = tabs[0];
    const isYouTube = currentTab.url.includes('youtube.com');
    
    setupEventListeners(currentTab.id, isYouTube);
  });
  
  function setupEventListeners(tabId, isYouTube) {
    // Go to YouTube button
    document.getElementById('go-to-youtube').addEventListener('click', function() {
      chrome.tabs.create({url: 'https://youtube.com'});
      window.close();
    });
    
    // Open Analyzer button
    document.getElementById('open-analyzer').addEventListener('click', function() {
      if (isYouTube) {
        chrome.tabs.sendMessage(tabId, {action: 'openAnalyzer'});
        window.close();
      } else {
        // If not on YouTube, go to YouTube first
        chrome.tabs.create({url: 'https://youtube.com'});
        window.close();
      }
    });
  }
  
});