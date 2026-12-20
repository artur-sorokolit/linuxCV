import { defineMiddleware } from 'hono/handler';
import type { AppEnv } from '../appEnv';
import { httpError } from '../httpError';
import type { SettingsReader } from '../ports/settingsStore';

export const chatSwitch = (settings: SettingsReader) =>
  defineMiddleware<AppEnv>(async (_c, next) => {
    if (!(await settings.load()).chatEnabled) {
      throw httpError(503, 'CHAT_UNAVAILABLE', 'The chat is switched off for now.');
    }
    await next();
  });
