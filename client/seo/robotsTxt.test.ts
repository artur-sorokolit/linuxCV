import { describe, expect, it } from 'vitest';
import { buildRobotsTxt, isProductionBuild } from './robotsTxt';

describe('buildRobotsTxt', () => {
  const robotsTxt = buildRobotsTxt('https://example.test/');

  it('lets every crawler index the whole site', () => {
    expect(robotsTxt).toMatch(/^User-agent: \*$/m);
    expect(robotsTxt).toMatch(/^Allow: \/$/m);
    expect(robotsTxt).not.toMatch(/^Disallow: \/\s*$/m);
  });

  it('points crawlers at the absolute sitemap address', () => {
    expect(robotsTxt).toMatch(/^Sitemap: https:\/\/example\.test\/sitemap\.xml$/m);
  });

  it('keeps every crawler away from a build that is not production', () => {
    expect(buildRobotsTxt('https://example.test/', false)).toBe('User-agent: *\nDisallow: /\n');
  });
});

describe('isProductionBuild', () => {
  it('treats the main branch on Cloudflare Pages as production', () => {
    expect(isProductionBuild({ CF_PAGES_BRANCH: 'main' })).toBe(true);
  });

  it('treats a local build as production, so local checks see the real files', () => {
    expect(isProductionBuild({})).toBe(true);
  });

  it('treats staging and every other branch as not production', () => {
    expect(isProductionBuild({ CF_PAGES_BRANCH: 'staging' })).toBe(false);
    expect(isProductionBuild({ CF_PAGES_BRANCH: 'feat/landing' })).toBe(false);
  });
});
