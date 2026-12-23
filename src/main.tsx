import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Font sesuai Prompt Induk §6: Fraunces (judul) + Source Sans 3 (isi),
// dari paket @fontsource (di-bundle ke aset same-origin — aman CSP & offline).
import '@fontsource/fraunces/600.css';
import '@fontsource/fraunces/700.css';
import '@fontsource/fraunces/900.css';
import '@fontsource/source-sans-3/400.css';
import '@fontsource/source-sans-3/600.css';
import '@fontsource/source-sans-3/700.css';
import './index.css';
import App from './App.tsx';
import { handleGoogleRedirect } from './lib/googleAuth';

// Handles the redirect fallback of the Google OAuth popup flow (must run before render).
handleGoogleRedirect();

// PWA: register the conservative service worker (production only).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
