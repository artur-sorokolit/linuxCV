import englishContent from 'virtual:site-content/en';
import type { Locale } from '@shared/data/locales';
import type { LocaleBundle } from './I18nContext';
import { en } from './messages/en';

export const englishBundle: LocaleBundle = { locale: 'en', content: englishContent, t: en };

const translatedBundles: Record<Exclude<Locale, 'en'>, () => Promise<LocaleBundle>> = {
  uk: async () => {
    const [content, messages] = await Promise.all([
      import('virtual:site-content/uk'),
      import('./messages/uk'),
    ]);
    return { locale: 'uk', content: content.default, t: messages.uk };
  },
  ru: async () => {
    const [content, messages] = await Promise.all([
      import('virtual:site-content/ru'),
      import('./messages/ru'),
    ]);
    return { locale: 'ru', content: content.default, t: messages.ru };
  },
};

export const loadLocaleBundle = (locale: Locale): Promise<LocaleBundle> =>
  locale === 'en' ? Promise.resolve(englishBundle) : translatedBundles[locale]();
