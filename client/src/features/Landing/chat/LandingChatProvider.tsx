import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { isTypingTarget } from '../hooks/isTypingTarget';
import type { ChatTopic } from './chatTopic';
import { LandingChatContext } from './landingChatContext';

const panelTopic: ChatTopic = { kind: 'panel' };

export const LandingChatProvider = ({ children }: { children: ReactNode }) => {
  const [isOpen, setOpen] = useState(false);
  const [hasBeenOpened, setHasBeenOpened] = useState(false);
  const [topic, setTopic] = useState<ChatTopic>(panelTopic);
  const returnFocusTo = useRef<HTMLElement | null>(null);

  const open = useCallback((nextTopic: ChatTopic = panelTopic) => {
    if (document.activeElement instanceof HTMLElement) {
      returnFocusTo.current = document.activeElement;
    }
    setTopic(nextTopic);
    setHasBeenOpened(true);
    setOpen(true);
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    returnFocusTo.current?.focus({ preventScroll: true });
    returnFocusTo.current = null;
  }, []);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      const opensChat =
        event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey) && !event.altKey;
      if (opensChat && !isTypingTarget(event.target)) {
        event.preventDefault();
        open();
      } else if (event.key === 'Escape' && isOpen) {
        close();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [isOpen, open, close]);

  const controls = useMemo(
    () => ({ isOpen, topic, hasBeenOpened, open, close }),
    [isOpen, topic, hasBeenOpened, open, close]
  );

  return <LandingChatContext.Provider value={controls}>{children}</LandingChatContext.Provider>;
};
