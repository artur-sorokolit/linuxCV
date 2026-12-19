import { describe, expect, it } from 'vitest';
import { loadChatSnapshot, saveChatSnapshot, type ChatSnapshot } from './chatSnapshot';

const memoryStorage = (initial: Record<string, string> = {}) => {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
    raw: () => Object.fromEntries(items),
  };
};

const snapshot: ChatSnapshot = {
  currentSessionId: '3f1b2c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
  messages: [
    { role: 'user', content: 'Has he led a team?', origin: { tag: 'from panel' } },
    { role: 'assistant', content: 'Yes, a team of 6.' },
  ],
};

describe('chat snapshot', () => {
  describe('when a visitor leaves the page and comes back in the same tab', () => {
    it('restores the conversation they had', () => {
      const storage = memoryStorage();
      saveChatSnapshot(storage, snapshot);

      expect(loadChatSnapshot(storage)).toEqual(snapshot);
    });

    it('keeps where each question was asked', () => {
      const storage = memoryStorage();
      saveChatSnapshot(storage, snapshot);

      expect(loadChatSnapshot(storage).messages[0]?.origin).toEqual({ tag: 'from panel' });
    });
  });

  describe('when nothing was saved yet', () => {
    it('starts an empty conversation', () => {
      expect(loadChatSnapshot(memoryStorage())).toEqual({ currentSessionId: null, messages: [] });
    });
  });

  describe('when the saved data is damaged', () => {
    it.each([
      'not json',
      '{"messages":"oops"}',
      '{"messages":[{"role":"robot","content":"x"}]}',
      'null',
    ])('starts empty instead of failing on %s', (raw) => {
      const storage = memoryStorage({ 'chat-snapshot': raw });

      expect(loadChatSnapshot(storage)).toEqual({ currentSessionId: null, messages: [] });
    });
  });

  describe('when the conversation is cleared', () => {
    it('forgets it', () => {
      const storage = memoryStorage();
      saveChatSnapshot(storage, snapshot);
      saveChatSnapshot(storage, { currentSessionId: null, messages: [] });

      expect(storage.raw()).toEqual({});
    });
  });

  describe('when there is no browser storage at all', () => {
    it('neither restores nor saves anything', () => {
      expect(() => saveChatSnapshot(null, snapshot)).not.toThrow();
      expect(loadChatSnapshot(null)).toEqual({ currentSessionId: null, messages: [] });
    });
  });

  describe('when the browser refuses to store data', () => {
    it('does not break the chat', () => {
      const storage = {
        getItem: () => {
          throw new Error('denied');
        },
        setItem: () => {
          throw new Error('denied');
        },
        removeItem: () => {
          throw new Error('denied');
        },
      };

      expect(() => saveChatSnapshot(storage, snapshot)).not.toThrow();
      expect(loadChatSnapshot(storage)).toEqual({ currentSessionId: null, messages: [] });
    });
  });
});
