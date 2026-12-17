import { analytics } from './analytics';
import { buildPosthogConfig, isLiveSite } from './posthogConfig';
import { logger } from './logger';

const token = import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN;
const host = import.meta.env.VITE_PUBLIC_POSTHOG_HOST;

const whenPageIsIdle = (work: () => void) => {
  const schedule = () => requestIdleCallback(work, { timeout: 3000 });
  if (document.readyState === 'complete') {
    schedule();
  } else {
    addEventListener('load', schedule, { once: true });
  }
};

const loadPosthog = async (token: string, host: string) => {
  const { default: posthog } = await import('posthog-js/dist/module.slim.no-external');
  const { AnalyticsExtensions, LogsExtensions } = await import('posthog-js/dist/extension-bundles');

  posthog.init(token, {
    ...buildPosthogConfig(host),
    __extensionClasses: { ...AnalyticsExtensions, ...LogsExtensions },
  });
  analytics.attach(posthog);
  logger.attach(posthog.logger);
};

export const startAnalytics = () => {
  if (!token || !host || !isLiveSite(window.location.hostname)) {
    return;
  }

  whenPageIsIdle(() => void loadPosthog(token, host));
};
