import type { Plugin } from 'vite';
import { contactLinks } from '../../shared/data/contacts';
import { profileData } from '../../shared/data/profile';
import { buildArdManifest } from './ardManifest';
import { buildLlmsTxt } from './llmsTxt';
import { buildRobotsTxt } from './robotsTxt';
import { buildSitePages } from './sitePages';
import { buildSitemapXml } from './sitemapXml';
import { sitePaths } from './sitePaths';

const seoFiles = [
  { fileName: 'robots.txt', source: buildRobotsTxt(contactLinks.website) },
  { fileName: 'sitemap.xml', source: buildSitemapXml(contactLinks.website, sitePaths) },
  {
    fileName: 'llms.txt',
    source: buildLlmsTxt(profileData, contactLinks, buildSitePages(profileData)),
  },
  { fileName: '.well-known/ard.json', source: buildArdManifest(profileData, contactLinks) },
];

export const seoFilesPlugin = (): Plugin => ({
  name: 'seo-files',
  apply: 'build',
  generateBundle() {
    seoFiles.forEach((file) => this.emitFile({ type: 'asset', ...file }));
  },
});
