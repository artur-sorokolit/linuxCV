import path from 'node:path';
import { parse } from 'yaml';
import { nodeContentSource } from '../../../shared/data/nodeContentSource';
import { loadSiteContent, type SiteContent } from '../../../shared/data/siteContent';

const contentDir = path.resolve(process.cwd(), '../shared/content');

let cachedContent: SiteContent | null = null;

export const englishSiteContent = (): SiteContent =>
  (cachedContent ??= loadSiteContent('en', nodeContentSource(contentDir, parse)));
