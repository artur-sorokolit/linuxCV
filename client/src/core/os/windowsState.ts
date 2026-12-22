export type WindowState = {
  id: string;
  isOpen: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  zIndex: number;
  view?: string;
};

export type Windows = Record<string, WindowState>;

export const terminalId = 'chat';

const baseZIndex = 30;

const isVisible = (window: WindowState) => window.isOpen && !window.isMinimized;

const topZIndex = (windows: Windows): number =>
  Math.max(baseZIndex, ...Object.values(windows).map(({ zIndex }) => zIndex));

const update = (windows: Windows, id: string, change: Partial<WindowState>): Windows =>
  windows[id] ? { ...windows, [id]: { ...windows[id], ...change } } : windows;

export const topWindowId = (windows: Windows): string | null =>
  Object.values(windows)
    .filter(isVisible)
    .reduce<WindowState | null>(
      (top, window) => (top && top.zIndex > window.zIndex ? top : window),
      null
    )?.id ?? null;

export const openWindow = (windows: Windows, id: string, view?: string): Windows => ({
  ...windows,
  [id]: {
    id,
    isOpen: true,
    isMinimized: false,
    isMaximized: Boolean(windows[id]?.isOpen && windows[id].isMaximized),
    zIndex: topZIndex(windows) + 1,
    view,
  },
});

export const closeWindow = (windows: Windows, id: string): Windows =>
  update(windows, id, { isOpen: false });

export const minimizeWindow = (windows: Windows, id: string): Windows =>
  update(windows, id, { isMinimized: true });

export const focusWindow = (windows: Windows, id: string): Windows =>
  topWindowId(windows) === id
    ? windows
    : update(windows, id, { isMinimized: false, zIndex: topZIndex(windows) + 1 });

export const toggleMaximize = (windows: Windows, id: string): Windows =>
  update(windows, id, { isMaximized: !windows[id]?.isMaximized });

export const startWindows = (initialWindowId: string | undefined, isMobile: boolean): Windows => {
  const windows = isMobile ? {} : openWindow({}, terminalId);
  return initialWindowId ? openWindow(windows, initialWindowId) : windows;
};
