import type { PostHogConfig } from 'posthog-js/dist/module.slim.no-external';
import { LINKS } from '@/shared/constants/links';

export const buildPosthogConfig = (host: string): Partial<PostHogConfig> => ({
  api_host: host,
  defaults: '2026-08-30',
  cookieless_mode: 'always',
  capture_pageview: 'history_change',
  disable_session_recording: true,
  disable_surveys: true,
  logs: {
    serviceName: 'linuxcv-client',
    environment: 'production',
  },
});

export const isLiveSite = (hostname: string) => hostname === new URL(LINKS.website).hostname;
