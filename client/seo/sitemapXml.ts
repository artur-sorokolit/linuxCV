import { buildAlternateLinks } from './siteMetadata';
import type { SitePage } from './sitePages';

export interface SitemapEntry {
  url: string;
  alternates: { hreflang: string; href: string }[];
}

const toUrlEntry = ({ url, alternates }: SitemapEntry) =>
  [
    '  <url>',
    `    <loc>${url}</loc>`,
    ...alternates.map(
      ({ hreflang, href }) =>
        `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}"/>`
    ),
    '  </url>',
  ].join('\n');

export const sitemapEntriesFor = (pages: readonly SitePage[], siteUrl: string): SitemapEntry[] =>
  pages.map((page) => ({
    url: new URL(page.path, siteUrl).href,
    alternates: buildAlternateLinks(page, siteUrl),
  }));

export const buildSitemapXml = (entries: readonly SitemapEntry[]): string =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries.map(toUrlEntry),
    '</urlset>',
    '',
  ].join('\n');
