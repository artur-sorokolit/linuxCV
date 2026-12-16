import type { Plugin } from 'vite';
import { contactLinks } from '../../shared/data/contacts';
import { buildRobotsTxt } from './robotsTxt';
import { buildSitemapXml } from './sitemapXml';
import { sitePaths } from './sitePaths';

const seoFiles = [
  { fileName: 'robots.txt', source: buildRobotsTxt(contactLinks.website) },
  { fileName: 'sitemap.xml', source: buildSitemapXml(contactLinks.website, sitePaths) },
];

export const seoFilesPlugin = (): Plugin => ({
  name: 'seo-files',
  apply: 'build',
  generateBundle() {
    seoFiles.forEach((file) => this.emitFile({ type: 'asset', ...file }));
  },
});
