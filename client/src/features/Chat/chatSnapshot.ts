import type { Message, MessageOrigin } from './chatTypes';

export type ChatSnapshot = {
  currentSessionId: string | null;
  messages: Message[];
};

type SnapshotStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const tabSnapshotStorage = (): SnapshotStorage | null => {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
};

const STORAGE_KEY = 'chat-snapshot';

const emptySnapshot = (): ChatSnapshot => ({ currentSessionId: null, messages: [] });

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isOrigin = (value: unknown): value is MessageOrigin =>
  isRecord(value) &&
  typeof value.tag === 'string' &&
  (value.hint === undefined || typeof value.hint === 'string');

const isMessage = (value: unknown): value is Message =>
  isRecord(value) &&
  (value.role === 'user' || value.role === 'assistant') &&
  typeof value.content === 'string' &&
  (value.origin === undefined || isOrigin(value.origin)) &&
  (value.isError === undefined || typeof value.isError === 'boolean');

const isSnapshot = (value: unknown): value is ChatSnapshot =>
  isRecord(value) &&
  (value.currentSessionId === null || typeof value.currentSessionId === 'string') &&
  Array.isArray(value.messages) &&
  value.messages.every(isMessage);

export const loadChatSnapshot = (storage: SnapshotStorage | null): ChatSnapshot => {
  try {
    if (storage === null) {
      return emptySnapshot();
    }
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) {
      return emptySnapshot();
    }
    const parsed: unknown = JSON.parse(raw);
    return isSnapshot(parsed) ? parsed : emptySnapshot();
  } catch {
    return emptySnapshot();
  }
};

export const saveChatSnapshot = (storage: SnapshotStorage | null, snapshot: ChatSnapshot): void => {
  try {
    if (storage === null) {
      return;
    }
    if (snapshot.messages.length === 0) {
      storage.removeItem(STORAGE_KEY);
      return;
    }
    storage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    return;
  }
};
