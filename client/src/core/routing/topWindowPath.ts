import type { WindowState } from '@/core/os/OSProvider';
import { isRoutedWindowId, pathForWindow, type RoutedWindowId } from './windowRoutes';

export const topRoutedWindowId = (
  windows: Record<string, WindowState>
): RoutedWindowId | undefined =>
  Object.values(windows)
    .filter((window) => window.isOpen && !window.isMinimized)
    .sort((first, second) => second.zIndex - first.zIndex)
    .map((window) => window.id)
    .find(isRoutedWindowId);

export const pathForTopWindow = (windows: Record<string, WindowState>): string => {
  const topWindowId = topRoutedWindowId(windows);
  return topWindowId ? pathForWindow(topWindowId) : '/';
};
