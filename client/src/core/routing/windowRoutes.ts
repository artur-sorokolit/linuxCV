import { defaultLocale, isLocale, type Locale } from '../../../../shared/data/locales';

export const routedWindowIds = [
  'about',
  'experience',
  'projects',
  'education',
  'tech',
  'contact',
] as const;

export type RoutedWindowId = (typeof routedWindowIds)[number];

export const isRoutedWindowId = (id: string): id is RoutedWindowId =>
  routedWindowIds.some((routedId) => routedId === id);

const localePrefix = (locale: Locale) => (locale === defaultLocale ? '' : `/${locale}`);

export const homePath = (locale: Locale): string => `${localePrefix(locale)}/`;

export const desktopPath = (locale: Locale): string => `${localePrefix(locale)}/desktop`;

export const pathForWindow = (id: RoutedWindowId, locale: Locale = defaultLocale): string =>
  `${localePrefix(locale)}/${id}`;

export const localeForPath = (pathname: string): Locale => {
  const [firstSegment = ''] = pathname.split('/').filter(Boolean);
  return isLocale(firstSegment) ? firstSegment : defaultLocale;
};

export const windowIdForPath = (pathname: string): RoutedWindowId | undefined => {
  const locale = localeForPath(pathname);
  return routedWindowIds.find((id) => pathForWindow(id, locale) === pathname.replace(/\/+$/, ''));
};

const withoutTrailingSlash = (pathname: string) => pathname.replace(/\/+$/, '');

export const isLandingPath = (pathname: string): boolean =>
  withoutTrailingSlash(pathname) === withoutTrailingSlash(homePath(localeForPath(pathname)));
