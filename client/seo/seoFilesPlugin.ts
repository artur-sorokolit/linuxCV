import type { Plugin } from 'vite';
import { buildArdManifest } from './ardManifest';
import { locales } from '../../shared/data/locales';
import { en } from '../src/i18n/messages/en';
import { ru } from '../src/i18n/messages/ru';
import { uk } from '../src/i18n/messages/uk';
import { allSiteContent } from './content';
import { buildLlmsTxt } from './llmsTxt';
import { buildNotFoundPage, notFoundFileName } from './notFoundPage';
import { buildRobotsTxt, isProductionBuild } from './robotsTxt';
import { buildLocalePages, buildSitePages } from './sitePages';
import { buildSitemapXml, sitemapEntriesFor } from './sitemapXml';

const buildSeoFiles = () => {
  const content = allSiteContent();
  const { profile, contacts } = content.en;
  const siteUrl = contacts.website;
  return [
    { fileName: 'robots.txt', source: buildRobotsTxt(siteUrl, isProductionBuild(process.env)) },
    {
      fileName: 'sitemap.xml',
      source: buildSitemapXml(sitemapEntriesFor(buildSitePages(content), siteUrl)),
    },
    {
      fileName: 'llms.txt',
      source: buildLlmsTxt(profile, contacts, buildLocalePages(content.en)),
    },
    { fileName: '.well-known/ard.json', source: buildArdManifest(profile, contacts) },
    ...locales.map((locale) => ({
      fileName: notFoundFileName(locale),
      source: buildNotFoundPage(
        locale,
        content[locale].profile.name,
        { en, uk, ru }[locale].notFound
      ),
    })),
  ];
};

export const seoFilesPlugin = (): Plugin => ({
  name: 'seo-files',
  apply: 'build',
  generateBundle() {
    buildSeoFiles().forEach((file) => this.emitFile({ type: 'asset', ...file }));
  },
});
