import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { mobileBreakpoint } from './core/viewport';
import { startVitalsReporting } from './core/vitals/startVitalsReporting';

const rootElement = document.getElementById('root')!;

const app = (
  <StrictMode>
    <App initialPath={window.location.pathname} />
  </StrictMode>
);

const prerenderMatchesViewport =
  rootElement.hasChildNodes() && window.innerWidth >= mobileBreakpoint;

if (prerenderMatchesViewport) {
  hydrateRoot(rootElement, app);
} else {
  createRoot(rootElement).render(app);
}

if (import.meta.env.PROD) {
  startVitalsReporting();
}
