import { useCallback, useMemo, useState } from 'react';
import type { RoutedWindowId } from '@/core/routing/windowRoutes';
import { mobileBreakpoint, useViewport } from '@/core/viewport';
import { OSContext } from './OSContext';
import * as windowsState from './windowsState';

type OSProviderProps = {
  children: React.ReactNode;
  initialWindowId?: RoutedWindowId;
};

export const OSProvider: React.FC<OSProviderProps> = ({ children, initialWindowId }) => {
  const isMobile = useViewport().width < mobileBreakpoint;
  const [windows, setWindows] = useState(() =>
    windowsState.startWindows(initialWindowId, isMobile)
  );

  const openWindow = useCallback(
    (id: string, view?: string) =>
      setWindows((current) => windowsState.openWindow(current, id, view)),
    []
  );
  const closeWindow = useCallback(
    (id: string) => setWindows((current) => windowsState.closeWindow(current, id)),
    []
  );
  const focusWindow = useCallback(
    (id: string) => setWindows((current) => windowsState.focusWindow(current, id)),
    []
  );
  const minimizeWindow = useCallback(
    (id: string) => setWindows((current) => windowsState.minimizeWindow(current, id)),
    []
  );
  const toggleMaximize = useCallback(
    (id: string) => setWindows((current) => windowsState.toggleMaximize(current, id)),
    []
  );

  const os = useMemo(
    () => ({
      windows,
      initialWindowId,
      isMobile,
      openWindow,
      closeWindow,
      minimizeWindow,
      focusWindow,
      toggleMaximize,
    }),
    [
      windows,
      initialWindowId,
      isMobile,
      openWindow,
      closeWindow,
      minimizeWindow,
      focusWindow,
      toggleMaximize,
    ]
  );

  return <OSContext.Provider value={os}>{children}</OSContext.Provider>;
};
