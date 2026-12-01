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

// Handle GitHub Pages SPA redirect (404.html -> root with ?/path)
(function() {
  const basePath = '/gomi-services-test';
  const search = window.location.search;
  if (search.startsWith('?/')) {
    // Replace the URL with the correct path without reload
    const path = search.slice(2); // Remove '?/'
    window.history.replaceState(null, '', basePath + path);
  }
})();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
)