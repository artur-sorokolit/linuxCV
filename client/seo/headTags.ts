import type { HtmlTagDescriptor } from 'vite';
import { locales, type Locale } from '../../shared/data/locales';
import type { SiteMetadata } from './siteMetadata';

const desktopBackground = '#0b0d16';

const openGraphLocales: Record<Locale, string> = { en: 'en_GB', uk: 'uk_UA', ru: 'ru_RU' };

const meta = (key: 'name' | 'property', value: string, content: string): HtmlTagDescriptor => ({
  tag: 'meta',
  attrs: { [key]: value, content },
});

const toScriptSafeJson = (data: object) => JSON.stringify(data).replace(/</g, '\\u003c');

const structuredData = (jsonLd?: object): HtmlTagDescriptor[] =>
  jsonLd
    ? [
        {
          tag: 'script',
          attrs: { type: 'application/ld+json' },
          children: toScriptSafeJson(jsonLd),
        },
      ]
    : [];

export const buildHeadTags = (metadata: SiteMetadata, jsonLd?: object): HtmlTagDescriptor[] => [
  { tag: 'title', children: metadata.title },
  meta('name', 'description', metadata.description),
  { tag: 'link', attrs: { rel: 'canonical', href: metadata.url } },
  ...metadata.alternates.map(({ hreflang, href }) => ({
    tag: 'link',
    attrs: { rel: 'alternate', hreflang, href },
  })),
  meta('name', 'theme-color', desktopBackground),
  meta('property', 'og:type', 'website'),
  meta('property', 'og:locale', openGraphLocales[metadata.locale]),
  ...locales
    .filter((locale) => locale !== metadata.locale)
    .map((locale) => meta('property', 'og:locale:alternate', openGraphLocales[locale])),
  meta('property', 'og:title', metadata.title),
  meta('property', 'og:description', metadata.description),
  meta('property', 'og:url', metadata.url),
  meta('property', 'og:image', metadata.image.url),
  meta('property', 'og:image:width', String(metadata.image.width)),
  meta('property', 'og:image:height', String(metadata.image.height)),
  meta('property', 'og:image:alt', metadata.image.alt),
  meta('name', 'twitter:card', 'summary_large_image'),
  ...structuredData(jsonLd),
];
