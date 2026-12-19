import { isOfferedLocale, type Locale } from '@shared/data/locales';

export const suggestedLocale = (
  browserLanguages: readonly string[],
  currentLocale: Locale
): Locale | null => {
  const preferred = browserLanguages
    .map((language) => language.split('-')[0].toLowerCase())
    .find(isOfferedLocale);
  return preferred && preferred !== currentLocale ? preferred : null;
};
