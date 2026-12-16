import { API_BASE_URL } from '@/core/config/api';
import { createVitalsReporter } from './vitalsReporter';

const VITALS_ENDPOINT = `${API_BASE_URL}/api/vitals`;

export const startVitalsReporting = () => {
  const reporter = createVitalsReporter({
    path: window.location.pathname,
    viewportWidth: window.innerWidth,
    send: (body) => navigator.sendBeacon(VITALS_ENDPOINT, body),
  });

  addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      reporter.flush();
    }
  });
  addEventListener('pagehide', reporter.flush);

  void import('web-vitals').then(({ onCLS, onFCP, onINP, onLCP, onTTFB }) => {
    for (const subscribe of [onCLS, onFCP, onINP, onLCP, onTTFB]) {
      subscribe(reporter.add);
    }
  });
};
