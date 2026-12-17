import { describe, expect, it } from 'vitest';
import { buildSitemapXml } from './sitemapXml';

const listedAddresses = (sitemap: string) =>
  [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, address]) => address);

const alternates = [
  { hreflang: 'en', href: 'https://example.test/experience' },
  { hreflang: 'uk', href: 'https://example.test/uk/experience' },
];

describe('buildSitemapXml', () => {
  const sitemap = buildSitemapXml([
    { url: 'https://example.test/experience', alternates },
    { url: 'https://example.test/uk/experience', alternates },
  ]);

  it('declares the sitemaps.org url set with the xhtml namespace for translations', () => {
    expect(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(sitemap).toContain(
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'
    );
    expect(sitemap.trimEnd().endsWith('</urlset>')).toBe(true);
  });

  it('lists every page as an absolute address', () => {
    expect(listedAddresses(sitemap)).toEqual([
      'https://example.test/experience',
      'https://example.test/uk/experience',
    ]);
  });

  it('lists the translations of every page', () => {
    expect(
      sitemap.match(
        /<xhtml:link rel="alternate" hreflang="uk" href="https:\/\/example.test\/uk\/experience"\/>/g
      )
    ).toHaveLength(2);
  });
});
