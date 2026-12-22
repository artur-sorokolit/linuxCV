import { useState, useSyncExternalStore } from 'react';
import { defaultChatWidth, parseChatWidth } from './chatWidth';

const storageKey = 'linuxcv:terminal-width';

const subscribe = (onChange: () => void) => {
  window.addEventListener('storage', onChange);
  return () => window.removeEventListener('storage', onChange);
};

const readWidth = () => {
  try {
    return parseChatWidth(window.localStorage.getItem(storageKey));
  } catch {
    return defaultChatWidth;
  }
};

const saveWidth = (width: number) => {
  try {
    window.localStorage.setItem(storageKey, String(width));
  } catch {
    return;
  }
};

export const useChatWidth = () => {
  const savedWidth = useSyncExternalStore(subscribe, readWidth, () => defaultChatWidth);
  const [resizedWidth, setResizedWidth] = useState<number | null>(null);

  const resize = (width: number) => {
    setResizedWidth(width);
    saveWidth(width);
  };

  return { width: resizedWidth ?? savedWidth, resize };
};
