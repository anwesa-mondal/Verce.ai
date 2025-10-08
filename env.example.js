// Environment variables template for Chrome Extension
// Copy this file to env.js and add your actual API keys

const ENV = {
  // Get your Groq API key from: https://console.groq.com/keys
  GROQ_API_KEY: '', // Add your Groq API key here: 'gsk_...'
  
  // Get your OpenAI API key from: https://platform.openai.com/api-keys (optional)
  OPENAI_API_KEY: '', // Add your OpenAI key if needed
  
  DEBUG_MODE: true
};

// Make it available globally for the extension
if (typeof window !== 'undefined') {
  window.ENV = ENV;
}

// Export for modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ENV;
}