import { describe, expect, it } from 'vitest';
import { buildRobotsTxt } from './robotsTxt';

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
});
