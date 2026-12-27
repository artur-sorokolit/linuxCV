import type { SitePage } from './sitePages';

const TITLES = 'space-grotesk-latin-wght-normal.woff2';
const TERMINAL = 'jetbrains-mono-latin-wght-normal.woff2';
const TEXT = 'inter-latin-wght-normal.woff2';
const CYRILLIC_TEXT = 'inter-cyrillic-wght-normal.woff2';
const CYRILLIC_TERMINAL = 'jetbrains-mono-cyrillic-wght-normal.woff2';

export const firstScreenFonts = ({
  locale,
  windowId,
  isDesktop,
}: Pick<SitePage, 'locale' | 'windowId' | 'isDesktop'>): string[] => [
  TITLES,
  TERMINAL,
  ...(windowId || isDesktop ? [TEXT] : []),
  ...(locale === 'en' ? [] : [CYRILLIC_TEXT, CYRILLIC_TERMINAL]),
];
