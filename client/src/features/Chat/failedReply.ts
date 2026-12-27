import type { Messages } from '@/i18n/messages/en';
import { describeChatError } from './chatError';
import type { Message } from './chatTypes';

export const isStopped = (error: unknown): boolean =>
  error instanceof Error && error.name === 'AbortError';

const reply = (content: string): Message => ({ role: 'assistant', content });

export const failedReply = (
  error: unknown,
  received: string,
  texts: Pick<Messages['chat'], 'stopped' | 'errors'>
): Message[] => {
  if (isStopped(error)) {
    return [reply(received || texts.stopped)];
  }
  const explanation = { ...reply(describeChatError(error, texts.errors)), isError: true };
  return received ? [reply(received), explanation] : [explanation];
};
