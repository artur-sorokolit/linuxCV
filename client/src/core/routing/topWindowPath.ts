import type { Windows } from '@/core/os/windowsState';
import type { Locale } from '@shared/data/locales';
import { desktopPath, isRoutedWindowId, pathForWindow, type RoutedWindowId } from './windowRoutes';

export const topRoutedWindowId = (windows: Windows): RoutedWindowId | undefined =>
  Object.values(windows)
    .filter((window) => window.isOpen && !window.isMinimized)
    .sort((first, second) => second.zIndex - first.zIndex)
    .map((window) => window.id)
    .find(isRoutedWindowId);

export const pathForTopWindow = (windows: Windows, locale: Locale = 'en'): string => {
  const topWindowId = topRoutedWindowId(windows);
  return topWindowId ? pathForWindow(topWindowId, locale) : desktopPath(locale);
};
