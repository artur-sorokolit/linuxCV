import { renderToString } from 'react-dom/server';
import englishContent from 'virtual:site-content/en';
import ukrainianContent from 'virtual:site-content/uk';
import russianContent from 'virtual:site-content/ru';
import type { Locale } from '@shared/data/locales';
import App from './App';
import { localeForPath } from './core/routing/windowRoutes';
import type { LocaleBundle } from './i18n/I18nContext';
import { en } from './i18n/messages/en';
import { uk } from './i18n/messages/uk';
import { ru } from './i18n/messages/ru';

const bundles: Record<Locale, LocaleBundle> = {
  en: { locale: 'en', content: englishContent, t: en },
  uk: { locale: 'uk', content: ukrainianContent, t: uk },
  ru: { locale: 'ru', content: russianContent, t: ru },
};

export const renderPage = (path: string): string =>
  renderToString(<App initialPath={path} bundle={bundles[localeForPath(path)]} />);
