import React from 'react';
import ReactDOM from 'react-dom/client';
import { ClerkProvider } from '@clerk/clerk-react';
import QuittApp from './QuittApp';
import { registerSW } from './lib/pwa';

// Register PWA service worker
registerSW();

const CLERK_KEY = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;

if (!CLERK_KEY) {
  console.warn('[Quitt] VITE_CLERK_PUBLISHABLE_KEY not set — running without auth');
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {CLERK_KEY ? (
      <ClerkProvider publishableKey={CLERK_KEY}>
        <QuittApp />
      </ClerkProvider>
    ) : (
      // Dev fallback: run without Clerk if key not configured
      <QuittApp />
    )}
  </React.StrictMode>
);
