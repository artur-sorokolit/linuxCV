import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { mobileBreakpoint } from './core/viewport';
import { startVitalsReporting } from './core/vitals/startVitalsReporting';
import { startAnalytics } from './core/analytics/startAnalytics';
import { localeForPath } from './core/routing/windowRoutes';
import { loadLocaleBundle } from './i18n/localeBundles';

const rootElement = document.getElementById('root')!;

const initialPath = window.location.pathname;
const bundle = await loadLocaleBundle(localeForPath(initialPath));

const app = (
  <StrictMode>
    <App initialPath={initialPath} bundle={bundle} />
  </StrictMode>
);

const prerenderMatchesViewport =
  rootElement.hasChildNodes() && window.innerWidth >= mobileBreakpoint;

if (prerenderMatchesViewport) {
  hydrateRoot(rootElement, app);
} else {
  const isDesktopHidden = getComputedStyle(rootElement).visibility === 'hidden';
  if (isDesktopHidden) {
    rootElement.replaceChildren();
  }
  createRoot(rootElement).render(app);
}

document.documentElement.classList.add('app-ready');

if (import.meta.env.PROD) {
  startVitalsReporting();
  startAnalytics(bundle.locale);
}
