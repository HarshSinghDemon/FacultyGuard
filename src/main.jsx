/**
 * LAYER 1 — PRESENTATION ENTRY POINT
 * Purpose: Mounts React application into the root DOM node.
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import '@designcodeio/threeui/style.css';
import App from './App.jsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
