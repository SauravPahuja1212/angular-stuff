/**
 * Main Entry Point for Cosmos Playground
 *
 * This file bootstraps the React application and sets up the global environment.
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// Global styles
import './index.css';

// Error reporting (you can add Sentry or similar here in production)
if (import.meta.env.PROD) {
  // Production error handling
  window.addEventListener('unhandledrejection', (event) => {
    console.error('Unhandled promise rejection:', event.reason);
  });

  window.addEventListener('error', (event) => {
    console.error('Global error:', event.error);
  });
}

// Development helpers
if (import.meta.env.DEV) {
  // Enable React DevTools
  if (typeof window !== 'undefined') {
    (window as any).__REACT_DEVTOOLS_GLOBAL_HOOK__?.onCommitFiberRoot;
  }
}

// Create root element
const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found. Make sure you have a div with id="root" in your HTML.');
}

const root = ReactDOM.createRoot(rootElement);

// Render the app
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Hot module replacement for Vite
if (import.meta.hot) {
  import.meta.hot.accept();
}
