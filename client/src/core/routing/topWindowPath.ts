import type { WindowState } from '@/core/os/OSProvider';
import type { Locale } from '@shared/data/locales';
import { desktopPath, isRoutedWindowId, pathForWindow, type RoutedWindowId } from './windowRoutes';

export const topRoutedWindowId = (
  windows: Record<string, WindowState>
): RoutedWindowId | undefined =>
  Object.values(windows)
    .filter((window) => window.isOpen && !window.isMinimized)
    .sort((first, second) => second.zIndex - first.zIndex)
    .map((window) => window.id)
    .find(isRoutedWindowId);

export const pathForTopWindow = (
  windows: Record<string, WindowState>,
  locale: Locale = 'en'
): string => {
  const topWindowId = topRoutedWindowId(windows);
  return topWindowId ? pathForWindow(topWindowId, locale) : desktopPath(locale);
};
