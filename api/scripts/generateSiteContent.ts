import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { nodeContentSource } from '../../shared/data/nodeContentSource';
import { loadSiteContent } from '../../shared/data/siteContent';

const root = path.resolve(import.meta.dirname, '..');
const contentDir = path.resolve(root, '../shared/content');
const outputDir = path.join(root, 'src/generated');

mkdirSync(outputDir, { recursive: true });
const content = loadSiteContent('en', nodeContentSource(contentDir, parse));

writeFileSync(
  path.join(outputDir, 'siteContent.en.ts'),
  [
    "import type { SiteContent } from '../../../shared/data/siteContent';",
    '',
    `export const siteContentEn: SiteContent = ${JSON.stringify(content, null, 2)};`,
    '',
  ].join('\n')
);
