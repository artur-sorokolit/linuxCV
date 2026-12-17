import { describe, it, expect } from 'vitest';
import { buildPosthogConfig, isLiveSite } from './posthogConfig';

const config = buildPosthogConfig('https://us.i.posthog.com');

describe('PostHog config', () => {
  it('sends events to the configured host', () => {
    expect(config.api_host).toBe('https://us.i.posthog.com');
  });

  it('stores nothing in the visitor browser, so no consent banner is needed', () => {
    expect(config.cookieless_mode).toBe('always');
  });

  it('never records sessions or shows surveys', () => {
    expect(config).toMatchObject({ disable_session_recording: true, disable_surveys: true });
  });

  it('counts a page view whenever the address changes as windows open', () => {
    expect(config.capture_pageview).toBe('history_change');
  });
});

describe('where analytics runs', () => {
  it('runs on the live site', () => {
    expect(isLiveSite('artur-sorokolit.uk')).toBe(true);
  });

  it('stays off on a local build, so test runs do not pollute visitor numbers', () => {
    expect(isLiveSite('localhost')).toBe(false);
  });

  it('stays off on Cloudflare preview deployments', () => {
    expect(isLiveSite('a1b2c3.linuxcv.pages.dev')).toBe(false);
  });
});
