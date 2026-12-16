import { useSyncExternalStore } from 'react';

export type Viewport = { width: number; height: number };

export const mobileBreakpoint = 768;

const prerenderViewport: Viewport = { width: 1440, height: 900 };

let currentViewport = prerenderViewport;

const readViewport = (): Viewport => {
  if (
    currentViewport.width !== window.innerWidth ||
    currentViewport.height !== window.innerHeight
  ) {
    currentViewport = { width: window.innerWidth, height: window.innerHeight };
  }
  return currentViewport;
};

const subscribeToResize = (onResize: () => void) => {
  window.addEventListener('resize', onResize);
  return () => window.removeEventListener('resize', onResize);
};

export const useViewport = (): Viewport =>
  useSyncExternalStore(subscribeToResize, readViewport, () => prerenderViewport);
