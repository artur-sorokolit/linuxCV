import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { createDb } from '../src/infrastructure/db/createDb';
import { D1AnswerStore } from '../src/infrastructure/db/d1AnswerStore';

const store = () => new D1AnswerStore(createDb(env));

const entry = (key: string, answer = 'TypeScript, React and Node.') => ({
  key,
  question: "What's your tech stack?",
  answer,
  modelUsed: 'vendor/model:free',
});

describe('D1AnswerStore', () => {
  it('finds nothing under an unknown key', async () => {
    expect(await store().find(crypto.randomUUID())).toBeUndefined();
  });

  it('returns a saved answer with the model that wrote it', async () => {
    const key = crypto.randomUUID();

    await store().save(entry(key));

    expect(await store().find(key)).toEqual({
      answer: 'TypeScript, React and Node.',
      modelUsed: 'vendor/model:free',
    });
  });

  it('replaces the answer when the same key is saved again', async () => {
    const key = crypto.randomUUID();

    await store().save(entry(key, 'First answer.'));
    await store().save(entry(key, 'Better answer.'));

    expect(await store().find(key)).toMatchObject({ answer: 'Better answer.' });
  });
});
