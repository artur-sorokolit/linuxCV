import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build, type HtmlTagDescriptor, type Plugin, type ResolvedConfig } from 'vite';
import { isLocale, locales, type Locale } from '../../shared/data/locales';
import type { SiteContent } from '../../shared/data/siteContent';
import { allSiteContent } from './content';
import { buildHeadTags } from './headTags';
import { firstScreenFonts } from './pageFonts';
import { buildPageHtml, fileNameForPath, serializeHeadTags } from './pageHtml';
import { buildPersonJsonLd, buildProfilePageJsonLd } from './profilePageJsonLd';
import { buildPageMetadata } from './siteMetadata';
import { buildSitePages, type SitePage } from './sitePages';

type RenderPage = (path: string) => string;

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

const alternateNamesFor = (content: Record<Locale, SiteContent>, locale: Locale) => [
  ...new Set(
    locales
      .map((other) => content[other].profile.name)
      .filter((name) => name !== content[locale].profile.name)
  ),
];

const structuredDataFor = (content: Record<Locale, SiteContent>, page: SitePage) => {
  const { profile, contacts, techStack } = content[page.locale];
  const alternateNames = alternateNamesFor(content, page.locale);
  return page.windowId || page.isDesktop
    ? buildPersonJsonLd(profile, contacts, techStack, { alternateNames })
    : buildProfilePageJsonLd(profile, contacts, techStack, {
        alternateNames,
        pageUrl: new URL(page.path, contacts.website).href,
      });
};

const translationModule = /^\0virtual:site-content\/(\w+)$|\/src\/i18n\/messages\/(\w+)\.ts$/;

const translationLocaleOf = (moduleId: string | null): Locale | null => {
  const [, contentLocale, messagesLocale] = moduleId?.match(translationModule) ?? [];
  const locale = contentLocale ?? messagesLocale;
  return locale && isLocale(locale) && locale !== 'en' ? locale : null;
};

type TranslationChunks = Partial<Record<Locale, string[]>>;

const preloadTags = (files: readonly string[] = []): HtmlTagDescriptor[] =>
  files.map((file) => ({
    tag: 'link',
    attrs: { rel: 'modulepreload', crossorigin: '', href: `/${file}` },
  }));

type FontFiles = Map<string, string>;

const fontPreloadTags = (page: SitePage, fontFiles: FontFiles): HtmlTagDescriptor[] =>
  firstScreenFonts(page).map((font) => {
    const file = fontFiles.get(font);
    if (!file) {
      throw new Error(`The build has no font ${font}`);
    }
    return {
      tag: 'link',
      attrs: { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: '', href: `/${file}` },
    };
  });

const pageHead = (
  content: Record<Locale, SiteContent>,
  page: SitePage,
  translationChunks: TranslationChunks,
  fontFiles: FontFiles
) => {
  const { profile, contacts } = content[page.locale];
  return serializeHeadTags([
    ...buildHeadTags(
      buildPageMetadata(page, contacts.website, profile),
      structuredDataFor(content, page)
    ),
    ...fontPreloadTags(page, fontFiles),
    ...preloadTags(translationChunks[page.locale]),
  ]);
};

export const prerenderPlugin = (): Plugin => {
  let config: ResolvedConfig;
  const translationChunks: TranslationChunks = {};
  const fontFiles: FontFiles = new Map();
  return {
    name: 'prerender',
    apply: (userConfig, { command }) => command === 'build' && !userConfig.build?.ssr,
    configResolved(resolvedConfig) {
      config = resolvedConfig;
    },
    generateBundle(_, bundle) {
      Object.values(bundle).forEach((output) => {
        const locale = output.type === 'chunk' ? translationLocaleOf(output.facadeModuleId) : null;
        if (output.type === 'asset' && output.fileName.endsWith('.woff2')) {
          output.names.forEach((name) => fontFiles.set(name, output.fileName));
        }
        if (locale) {
          translationChunks[locale] = [...(translationChunks[locale] ?? []), output.fileName];
        }
      });
    },
    async closeBundle() {
      const renderPage = await buildRenderer(config);
      const outDir = path.resolve(config.root, config.build.outDir);
      const template = await readFile(path.join(outDir, 'index.html'), 'utf8');
      const content = allSiteContent();
      await Promise.all(
        buildSitePages(content).map(async (page) => {
          const file = path.join(outDir, fileNameForPath(page.path));
          await mkdir(path.dirname(file), { recursive: true });
          await writeFile(
            file,
            buildPageHtml(
              template,
              renderPage(page.path),
              pageHead(content, page, translationChunks, fontFiles),
              page.locale
            )
          );
        })
      );
    },
  };
};
