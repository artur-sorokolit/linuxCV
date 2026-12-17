import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';
import { locales, type Locale } from '../../shared/data/locales';
import { nodeContentSource } from '../../shared/data/nodeContentSource';
import { loadSiteContent, type SiteContent } from '../../shared/data/siteContent';

export const contentDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../shared/content'
);

export const siteContentFor = (locale: Locale): SiteContent =>
  loadSiteContent(locale, nodeContentSource(contentDir, parse));

export const allSiteContent = (): Record<Locale, SiteContent> =>
  Object.fromEntries(locales.map((locale) => [locale, siteContentFor(locale)])) as Record<
    Locale,
    SiteContent
  >;
