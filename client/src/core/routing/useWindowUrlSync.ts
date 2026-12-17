import { useEffect, useRef } from 'react';
import { useI18n } from '@/i18n/I18nContext';
import { useOS } from '@/core/os/OSContext';
import { decideHistoryUpdate, type HistoryUpdate } from './historyUpdate';
import { pathForTopWindow, topRoutedWindowId } from './topWindowPath';
import { windowIdForPath } from './windowRoutes';

const windowEntryState = { windowEntry: true };

const isWindowEntry = (state: unknown) =>
  typeof state === 'object' && state !== null && 'windowEntry' in state;

const historyActions: Record<HistoryUpdate, (path: string) => void> = {
  none: () => undefined,
  push: (path) => window.history.pushState(windowEntryState, '', path),
  replace: (path) => window.history.replaceState(null, '', path),
  back: () => window.history.back(),
};

export const useWindowUrlSync = () => {
  const { windows, isMobile, openWindow, closeWindow } = useOS();
  const { locale, t } = useI18n();
  const windowsRef = useRef(windows);
  const previousTopIdRef = useRef(topRoutedWindowId(windows));

  useEffect(() => {
    windowsRef.current = windows;
    const previousTop = previousTopIdRef.current ? windows[previousTopIdRef.current] : undefined;
    previousTopIdRef.current = topRoutedWindowId(windows);
    const nextPath = pathForTopWindow(windows, locale);
    const update = decideHistoryUpdate({
      isMobile,
      currentPath: window.location.pathname,
      nextPath,
      previousTopStillVisible: !previousTop || (previousTop.isOpen && !previousTop.isMinimized),
      currentEntryPushed: isWindowEntry(window.history.state),
    });
    historyActions[update](nextPath);
  }, [windows, isMobile, locale]);

  useEffect(() => {
    const syncWindowsWithAddress = () => {
      const targetId = windowIdForPath(window.location.pathname);
      const topId = topRoutedWindowId(windowsRef.current);
      if (topId && topId !== targetId) {
        closeWindow(topId);
      }
      if (targetId && !windowsRef.current[targetId]?.isOpen) {
        openWindow(targetId, t.windowTitles[targetId]);
      }
    };
    window.addEventListener('popstate', syncWindowsWithAddress);
    return () => window.removeEventListener('popstate', syncWindowsWithAddress);
  }, [openWindow, closeWindow, t]);
};
