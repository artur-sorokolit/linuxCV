import { describe, expect, it } from 'vitest';
import { buildSitemapXml } from './sitemapXml';

const listedAddresses = (sitemap: string) =>
  [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, address]) => address);

describe('buildSitemapXml', () => {
  const sitemap = buildSitemapXml('https://example.test/', ['/', '/experience']);

  it('declares the sitemaps.org url set', () => {
    expect(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(sitemap).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(sitemap.trimEnd().endsWith('</urlset>')).toBe(true);
  });

  it('lists every page as an absolute address', () => {
    expect(listedAddresses(sitemap)).toEqual([
      'https://example.test/',
      'https://example.test/experience',
    ]);
  });
});
