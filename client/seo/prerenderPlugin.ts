import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, type Plugin, type ResolvedConfig } from 'vite';
import { contactLinks } from '../../shared/data/contacts';
import { profileData } from '../../shared/data/profile';
import { techStackData } from '../../shared/data/techStack';
import { buildHeadTags } from './headTags';
import { buildPageHtml, fileNameForPath, serializeHeadTags } from './pageHtml';
import { buildPersonJsonLd, buildProfilePageJsonLd } from './profilePageJsonLd';
import { buildPageMetadata } from './siteMetadata';
import { buildSitePages, type SitePage } from './sitePages';

type RenderPage = (path: string) => string;

const profilePageJsonLd = buildProfilePageJsonLd(profileData, contactLinks, techStackData);
const personJsonLd = buildPersonJsonLd(profileData, contactLinks, techStackData);

const isServerEntry = (module: unknown): module is { renderPage: RenderPage } =>
  typeof module === 'object' &&
  module !== null &&
  'renderPage' in module &&
  typeof module.renderPage === 'function';

const buildRenderer = async (config: ResolvedConfig): Promise<RenderPage> => {
  const serverOutDir = path.join(config.cacheDir, 'prerender');
  await build({
    root: config.root,
    mode: config.mode,
    logLevel: 'warn',
    build: { ssr: 'src/entry-server.tsx', outDir: serverOutDir, emptyOutDir: true },
  });
  const serverEntry: unknown = await import(
    `${pathToFileURL(path.join(serverOutDir, 'entry-server.js')).href}?build=${Date.now()}`
  );
  if (!isServerEntry(serverEntry)) {
    throw new Error('The prerender entry must export renderPage');
  }
  return serverEntry.renderPage;
};

const pageHead = (page: SitePage) =>
  serializeHeadTags(
    buildHeadTags(
      buildPageMetadata(page, contactLinks.website, profileData),
      page.path === '/' ? profilePageJsonLd : personJsonLd
    )
  );

export const prerenderPlugin = (): Plugin => {
  let config: ResolvedConfig;
  return {
    name: 'prerender',
    apply: (userConfig, { command }) => command === 'build' && !userConfig.build?.ssr,
    configResolved(resolvedConfig) {
      config = resolvedConfig;
    },
    async closeBundle() {
      const renderPage = await buildRenderer(config);
      const outDir = path.resolve(config.root, config.build.outDir);
      const template = await readFile(path.join(outDir, 'index.html'), 'utf8');
      await Promise.all(
        buildSitePages(profileData).map((page) =>
          writeFile(
            path.join(outDir, fileNameForPath(page.path)),
            buildPageHtml(template, renderPage(page.path), pageHead(page))
          )
        )
      );
    },
  };
};
