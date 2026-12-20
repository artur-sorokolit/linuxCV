import { createExecutionContext } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createLlmServices } from '../src/llm/llmServices';
import { DEFAULT_SETTINGS, type SiteSettings } from '../src/settings/siteSettings';

const MODEL = 'nvidia/nemotron-3-ultra-550b-a55b:free';

const appWith = (changes: Partial<SiteSettings>) =>
  createApp({
    llm: createLlmServices('test-openrouter-key'),
    settings: { load: async () => ({ ...DEFAULT_SETTINGS, ...changes }) },
  });

const post = (app: ReturnType<typeof appWith>, path: string, json: unknown) =>
  app.fetch(
    new Request(`https://api.test${path}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'cf-connecting-ip': crypto.randomUUID(),
        'x-visitor-id': crypto.randomUUID(),
      },
      body: JSON.stringify(json),
    }),
    env,
    createExecutionContext()
  );

const chatOff = appWith({ chatEnabled: false });

describe('chat switched off in the admin panel', () => {
  it.each([
    ['starting a conversation', '/api/chat/sessions', { model: MODEL }],
    [
      'streaming an answer',
      '/api/chat/stream',
      { message: 'Hi', sessionId: crypto.randomUUID(), model: MODEL },
    ],
    [
      'asking for a whole answer',
      '/api/chat',
      { message: 'Hi', sessionId: crypto.randomUUID(), model: MODEL },
    ],
  ])('turns away %s with the chat unavailable code', async (_case, path, body) => {
    const response = await post(chatOff, path, body);

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({
      success: false,
      error: { code: 'CHAT_UNAVAILABLE' },
    });
  });

  it('keeps starting conversations while the chat is on', async () => {
    const response = await post(appWith({ chatEnabled: true }), '/api/chat/sessions', {
      model: MODEL,
    });

    expect(response.status).toBe(201);
  });
});
