import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'

// Register service worker for offline support
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/gomi-services-test/sw.js').catch(() => {
      // SW registration failed, continue without it
    })
  })
}

// Handle GitHub Pages SPA redirect (404.html -> root with #path)
(function() {
  const basePath = '/gomi-services-test';
  const hash = window.location.hash;
  if (hash.startsWith('#')) {
    // Replace the URL with the correct path without reload
    const path = hash.slice(1); // Remove '#'
    if (path && path !== '/') {
      window.history.replaceState(null, '', basePath + path);
    } else {
      window.history.replaceState(null, '', basePath + '/');
    }
  }
})();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)