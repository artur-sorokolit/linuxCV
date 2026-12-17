import { readdirSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { isLocale } from '../../shared/data/locales';
import { contentDir, siteContentFor } from './content';

const MODULE_PREFIX = 'virtual:site-content/';
const RESOLVED_PREFIX = `\0${MODULE_PREFIX}`;

const contentFiles = () =>
  readdirSync(contentDir, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith('.md'))
    .map((file) => path.join(contentDir, file));

export const siteContentPlugin = (): Plugin => ({
  name: 'site-content',
  resolveId(id) {
    return id.startsWith(MODULE_PREFIX) && isLocale(id.slice(MODULE_PREFIX.length))
      ? `\0${id}`
      : undefined;
  },
  load(id) {
    if (!id.startsWith(RESOLVED_PREFIX)) {
      return undefined;
    }
    const locale = id.slice(RESOLVED_PREFIX.length);
    if (!isLocale(locale)) {
      return undefined;
    }
    contentFiles().forEach((file) => this.addWatchFile(file));
    return `export default ${JSON.stringify(siteContentFor(locale))};`;
  },
});
