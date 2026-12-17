import type { Plugin } from 'vite';
import { buildArdManifest } from './ardManifest';
import { allSiteContent } from './content';
import { buildLlmsTxt } from './llmsTxt';
import { buildRobotsTxt } from './robotsTxt';
import { buildLocalePages, buildSitePages } from './sitePages';
import { buildSitemapXml, sitemapEntriesFor } from './sitemapXml';

const buildSeoFiles = () => {
  const content = allSiteContent();
  const { profile, contacts } = content.en;
  const siteUrl = contacts.website;
  return [
    { fileName: 'robots.txt', source: buildRobotsTxt(siteUrl) },
    {
      fileName: 'sitemap.xml',
      source: buildSitemapXml(sitemapEntriesFor(buildSitePages(content), siteUrl)),
    },
    {
      fileName: 'llms.txt',
      source: buildLlmsTxt(profile, contacts, buildLocalePages(content.en)),
    },
    { fileName: '.well-known/ard.json', source: buildArdManifest(profile, contacts) },
  ];
};

export const seoFilesPlugin = (): Plugin => ({
  name: 'seo-files',
  apply: 'build',
  generateBundle() {
    buildSeoFiles().forEach((file) => this.emitFile({ type: 'asset', ...file }));
  },
});
