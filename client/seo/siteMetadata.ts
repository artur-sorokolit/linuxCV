import { defaultLocale, locales, type Locale } from '../../shared/data/locales';
import type { ProfileData } from '../../shared/data/profile';
import { desktopPath, homePath, pathForWindow } from '../src/core/routing/windowRoutes';
import type { SitePage } from './sitePages';

export interface AlternateLink {
  hreflang: string;
  href: string;
}

export interface SiteMetadata {
  title: string;
  description: string;
  url: string;
  locale: Locale;
  alternates: AlternateLink[];
  image: { url: string; width: number; height: number; alt: string };
}

const translationOf = (page: SitePage, locale: Locale) => {
  if (page.windowId) {
    return pathForWindow(page.windowId, locale);
  }
  return page.isDesktop ? desktopPath(locale) : homePath(locale);
};

export const buildAlternateLinks = (page: SitePage, siteUrl: string): AlternateLink[] => [
  ...locales.map((locale) => ({
    hreflang: locale,
    href: new URL(translationOf(page, locale), siteUrl).href,
  })),
  { hreflang: 'x-default', href: new URL(translationOf(page, defaultLocale), siteUrl).href },
];

export const buildPageMetadata = (
  page: SitePage,
  siteUrl: string,
  profile: ProfileData
): SiteMetadata => ({
  title: page.title,
  description: page.description,
  url: new URL(page.path, siteUrl).href,
  locale: page.locale,
  alternates: buildAlternateLinks(page, siteUrl),
  image: {
    url: new URL('/og-image.jpg', siteUrl).href,
    width: 1200,
    height: 630,
    alt: `${profile.name}, ${profile.role}`,
  },
});
