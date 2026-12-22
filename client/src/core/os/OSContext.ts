import { createContext, useContext } from 'react';
import type { RoutedWindowId } from '@/core/routing/windowRoutes';
import type { Windows } from './windowsState';

export type OSContextType = {
  windows: Windows;
  initialWindowId?: RoutedWindowId;
  isMobile: boolean;
  openWindow: (id: string, view?: string) => void;
  closeWindow: (id: string) => void;
  minimizeWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  toggleMaximize: (id: string) => void;
};

export const OSContext = createContext<OSContextType | undefined>(undefined);

export const useOS = () => {
  const context = useContext(OSContext);
  if (!context) {
    throw new Error('useOS must be used within OSProvider');
  }
  return context;
};
