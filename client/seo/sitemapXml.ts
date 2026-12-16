const toUrlEntry = (address: string) => `  <url>\n    <loc>${address}</loc>\n  </url>`;

export const buildSitemapXml = (siteUrl: string, paths: readonly string[]): string =>
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...paths.map((sitePath) => toUrlEntry(new URL(sitePath, siteUrl).href)),
    '</urlset>',
    '',
  ].join('\n');
