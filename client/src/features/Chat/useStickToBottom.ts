import { useCallback, useEffect, useRef } from 'react';
import type { Message } from './chatTypes';
import { isNearBottom } from './streamView';

interface ChatOutput {
  messages: Message[];
  isLoading: boolean;
  streamText: string | undefined;
}

export const useStickToBottom = ({ messages, isLoading, streamText }: ChatOutput) => {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesScrollRef = useRef<HTMLDivElement | null>(null);
  const stickToBottomRef = useRef(true);

  useEffect(() => {
    const container = messagesScrollRef.current;
    if (!container) {
      return;
    }
    const onScroll = () => {
      stickToBottomRef.current = isNearBottom(container);
    };
    container.addEventListener('scroll', onScroll, { passive: true });
    return () => container.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (messages.length > 0 && stickToBottomRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading]);

  useEffect(() => {
    const container = messagesScrollRef.current;
    if (container && stickToBottomRef.current) {
      container.scrollTop = container.scrollHeight;
    }
  }, [streamText]);

  const stickToBottom = useCallback(() => {
    stickToBottomRef.current = true;
  }, []);

  return { messagesEndRef, messagesScrollRef, stickToBottom };
};
