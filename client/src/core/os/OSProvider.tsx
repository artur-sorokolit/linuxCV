import { useState, useCallback } from 'react';
import { useI18n } from '@/i18n/I18nContext';
import type { RoutedWindowId } from '@/core/routing/windowRoutes';
import { mobileBreakpoint, useViewport } from '@/core/viewport';
import { OSContext } from './OSContext';

export type WindowState = {
  id: string;
  title: string;
  isOpen: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  zIndex: number;
  content?: React.ReactNode;
};

const baseZIndex = 30;

const initialWindows = (
  title: string,
  initialWindowId?: RoutedWindowId
): Record<string, WindowState> =>
  initialWindowId
    ? {
        [initialWindowId]: {
          id: initialWindowId,
          title,
          isOpen: true,
          isMinimized: false,
          isMaximized: false,
          zIndex: baseZIndex + 1,
        },
      }
    : {};

type OSProviderProps = {
  children: React.ReactNode;
  initialWindowId?: RoutedWindowId;
};

export const OSProvider: React.FC<OSProviderProps> = ({ children, initialWindowId }) => {
  const { t } = useI18n();
  const [windows, setWindows] = useState(() =>
    initialWindows(initialWindowId ? t.windowTitles[initialWindowId] : '', initialWindowId)
  );
  const [activeWindowId, setActiveWindowId] = useState<string | null>(initialWindowId ?? null);
  const [maxZIndex, setMaxZIndex] = useState(initialWindowId ? baseZIndex + 1 : baseZIndex);
  const isMobile = useViewport().width < mobileBreakpoint;

  const openWindow = useCallback(
    (id: string, title: string, content?: React.ReactNode) => {
      setWindows((prev) => ({
        ...prev,
        [id]: {
          id,
          title,
          isOpen: true,
          isMinimized: false,
          isMaximized: false,
          zIndex: maxZIndex + 1,
          content: content || prev[id]?.content,
        },
      }));
      setActiveWindowId(id);
      setMaxZIndex((prev) => prev + 1);
    },
    [maxZIndex]
  );

  const closeWindow = useCallback(
    (id: string) => {
      setWindows((prev) => {
        const win = prev[id];
        if (!win) {
          return prev;
        }
        return {
          ...prev,
          [id]: { ...win, isOpen: false },
        };
      });
      if (activeWindowId === id) {
        setActiveWindowId(null);
      }
    },
    [activeWindowId]
  );

  const focusWindow = useCallback(
    (id: string) => {
      setWindows((prev) => ({
        ...prev,
        [id]: { ...prev[id], zIndex: maxZIndex + 1, isMinimized: false },
      }));
      setActiveWindowId(id);
      setMaxZIndex((prev) => prev + 1);
    },
    [maxZIndex]
  );

  const toggleMinimize = useCallback(
    (id: string) => {
      setWindows((prev) => ({
        ...prev,
        [id]: { ...prev[id], isMinimized: true },
      }));
      if (activeWindowId === id) {
        setActiveWindowId(null);
      }
    },
    [activeWindowId]
  );

  const toggleMaximize = useCallback((id: string) => {
    setWindows((prev) => {
      const win = prev[id];
      if (!win) {
        return prev;
      }
      return {
        ...prev,
        [id]: { ...win, isMaximized: !win.isMaximized },
      };
    });
  }, []);

  return (
    <OSContext.Provider
      value={{
        windows,
        activeWindowId,
        initialWindowId,
        isMobile,
        openWindow,
        closeWindow,
        toggleMinimize,
        focusWindow,
        toggleMaximize,
      }}
    >
      {children}
    </OSContext.Provider>
  );
};
