import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { useViewport } from '@/core/viewport';

const WIDTH_STORAGE_KEY = 'linuxcv:chat-widget-width:v2';
const WIDTH_CHANGE_EVENT = 'linuxcv:chat-widget-width-change';
export const DEFAULT_CHAT_WIDTH = 580;
const MIN_CHAT_WIDTH = 320;
const MAX_CHAT_WIDTH = 960;
const VIEWPORT_RESERVE = 160;
const BASE_WIDTH_SHARE = 0.6;
const RESIZE_BODY_CLASS = 'chat-resize-active';

export const CHAT_WIDTH_KEYBOARD_STEP = 24;

type ResizeOrigin = {
  pointerX: number;
  width: number;
};

export type ChatWidgetWidth = {
  width: number;
  minWidth: number;
  maxWidth: number;
  isResizing: boolean;
  startResize: (event: ReactPointerEvent<HTMLElement>) => void;
  adjustWidth: (delta: number) => void;
  resetWidth: () => void;
};

export const baseChatWidth = (viewportWidth: number): number =>
  Math.max(
    MIN_CHAT_WIDTH,
    Math.min(DEFAULT_CHAT_WIDTH, Math.floor(viewportWidth * BASE_WIDTH_SHARE))
  );

const getMaxWidth = (viewportWidth: number): number =>
  Math.max(MIN_CHAT_WIDTH, Math.min(MAX_CHAT_WIDTH, viewportWidth - VIEWPORT_RESERVE));

const clampWidth = (width: number, viewportWidth: number): number =>
  Math.min(Math.max(Math.round(width), MIN_CHAT_WIDTH), getMaxWidth(viewportWidth));

const readStoredWidth = (): number | null => {
  try {
    const storedWidth = Number.parseInt(window.localStorage.getItem(WIDTH_STORAGE_KEY) ?? '', 10);
    return Number.isFinite(storedWidth) ? storedWidth : null;
  } catch {
    return null;
  }
};

const writeStoredWidth = (width: number): void => {
  try {
    window.localStorage.setItem(WIDTH_STORAGE_KEY, String(width));
  } catch {
    return;
  }
};

const clearStoredWidth = (): void => {
  try {
    window.localStorage.removeItem(WIDTH_STORAGE_KEY);
  } catch {
    return;
  } finally {
    window.dispatchEvent(new Event(WIDTH_CHANGE_EVENT));
  }
};

const subscribeToStoredWidth = (onChange: () => void) => {
  window.addEventListener('storage', onChange);
  window.addEventListener(WIDTH_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(WIDTH_CHANGE_EVENT, onChange);
  };
};

const prerenderWidth = (): number | null => null;

export const useChatWidgetWidth = (): ChatWidgetWidth => {
  const viewportWidth = useViewport().width;
  const storedWidth = useSyncExternalStore(subscribeToStoredWidth, readStoredWidth, prerenderWidth);
  const [resizedWidth, setResizedWidth] = useState<number | null>(null);
  const preferredWidth = resizedWidth ?? storedWidth;
  const [isResizing, setIsResizing] = useState(false);
  const resizeOriginRef = useRef<ResizeOrigin | null>(null);

  const width = clampWidth(preferredWidth ?? baseChatWidth(viewportWidth), viewportWidth);

  const setClampedWidth = useCallback((nextWidth: number) => {
    setResizedWidth(clampWidth(nextWidth, window.innerWidth));
  }, []);

  useEffect(() => {
    if (isResizing || resizedWidth === null) {
      return;
    }
    writeStoredWidth(resizedWidth);
  }, [isResizing, resizedWidth]);

  useEffect(() => {
    if (!isResizing) {
      return;
    }

    const applyPointerWidth = (event: PointerEvent) => {
      const resizeOrigin = resizeOriginRef.current;
      if (!resizeOrigin) {
        return;
      }
      setClampedWidth(resizeOrigin.width + event.clientX - resizeOrigin.pointerX);
    };

    const stopResize = () => {
      resizeOriginRef.current = null;
      setIsResizing(false);
    };

    document.body.classList.add(RESIZE_BODY_CLASS);
    window.addEventListener('pointermove', applyPointerWidth);
    window.addEventListener('pointerup', stopResize);
    window.addEventListener('pointercancel', stopResize);

    return () => {
      document.body.classList.remove(RESIZE_BODY_CLASS);
      window.removeEventListener('pointermove', applyPointerWidth);
      window.removeEventListener('pointerup', stopResize);
      window.removeEventListener('pointercancel', stopResize);
    };
  }, [isResizing, setClampedWidth]);

  const startResize = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (event.button !== 0) {
        return;
      }
      event.preventDefault();
      resizeOriginRef.current = { pointerX: event.clientX, width };
      setIsResizing(true);
    },
    [width]
  );

  const adjustWidth = useCallback(
    (delta: number) => {
      setClampedWidth(width + delta);
    },
    [setClampedWidth, width]
  );

  const resetWidth = useCallback(() => {
    setResizedWidth(null);
    clearStoredWidth();
  }, []);

  return {
    width,
    minWidth: MIN_CHAT_WIDTH,
    maxWidth: getMaxWidth(viewportWidth),
    isResizing,
    startResize,
    adjustWidth,
    resetWidth,
  };
};
