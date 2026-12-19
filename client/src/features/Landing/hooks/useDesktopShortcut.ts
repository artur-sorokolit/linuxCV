import { useEffect } from 'react';
import { desktopPath } from '@/core/routing/windowRoutes';
import { useI18n } from '@/i18n/I18nContext';
import { isTypingTarget } from './isTypingTarget';
import { replayStartx } from './startxReplay';

export const useDesktopShortcut = () => {
  const { locale } = useI18n();

  useEffect(() => {
    const openDesktopOnD = (event: KeyboardEvent) => {
      const hasModifier = event.ctrlKey || event.metaKey || event.altKey;
      if (event.key.toLowerCase() !== 'd' || hasModifier || isTypingTarget(event.target)) {
        return;
      }
      replayStartx();
      window.location.assign(desktopPath(locale));
    };
    window.addEventListener('keydown', openDesktopOnD);
    return () => window.removeEventListener('keydown', openDesktopOnD);
  }, [locale]);
};
