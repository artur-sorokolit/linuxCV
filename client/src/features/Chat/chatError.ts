import type { Messages } from '@/i18n/messages/en';

type ChatErrorTexts = Messages['chat']['errors'];
type PlainText = Exclude<keyof ChatErrorTexts, 'serverUnavailable' | 'unknown'>;

export class ChatRequestError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status = 0) {
    super(message);
    this.name = 'ChatRequestError';
    this.code = code;
    this.status = status;
  }
}

const textForCode: Record<string, PlainText> = {
  NETWORK: 'network',
  RATE_LIMITED: 'rateLimited',
  DAILY_LIMIT: 'dailyLimit',
  RATE_LIMIT_EXCEEDED: 'modelsBusy',
  MODEL_TIMEOUT: 'modelTimeout',
  MODEL_ERROR: 'modelError',
  CHAT_UNAVAILABLE: 'chatUnavailable',
  AUTH_ERROR: 'chatUnavailable',
  STREAM_CUT: 'streamCut',
  SESSION_NOT_FOUND: 'sessionNotFound',
  VALIDATION_ERROR: 'invalidMessage',
  PAYLOAD_TOO_LARGE: 'invalidMessage',
  BAD_REQUEST: 'invalidMessage',
};

export const describeChatError = (error: unknown, texts: ChatErrorTexts): string => {
  if (!(error instanceof ChatRequestError)) {
    return texts.unknown('UNKNOWN');
  }
  if (error.code === 'SERVER_UNAVAILABLE') {
    return texts.serverUnavailable(error.status);
  }
  const key = textForCode[error.code];
  return key ? texts[key] : texts.unknown(error.code);
};
