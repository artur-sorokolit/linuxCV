import { createContext, useContext } from 'react';
import type { Locale } from '@shared/data/locales';
import type { SiteContent } from '@shared/data/siteContent';
import type { Messages } from './messages/en';

export interface LocaleBundle {
  locale: Locale;
  content: SiteContent;
  t: Messages;
}

export const I18nContext = createContext<LocaleBundle | null>(null);

export const useI18n = (): LocaleBundle => {
  const bundle = useContext(I18nContext);
  if (!bundle) {
    throw new Error('useI18n must be used inside I18nContext');
  }
  return bundle;
};
