// Runtime config for Vacafy web. Override API base without rebuilding.
// Example: set to your deployed FastAPI URL.
// window.__VACAFY_API_BASE__ = 'https://api.yourdomain.com';

// Development: point to Groq-enabled backend on port 8010
// This makes the web app call FastAPI at http://127.0.0.1:8010 instead of the default 8000.
window.__VACAFY_API_BASE__ = 'http://127.0.0.1:8010';
