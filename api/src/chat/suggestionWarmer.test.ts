import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mock, type MockProxy } from 'vitest-mock-extended';
import type { LLMProvider, LLMStream } from './chatTypes';
import { warmSuggestions, type WarmableCache } from './suggestionWarmer';

const MODEL = 'vendor/model:free';

const streamOf = (chunks: string[]): LLMStream => ({
  modelUsed: MODEL,
  text: (async function* () {
    yield* chunks;
  })(),
});

const codeDump = ['```ts', ...Array(30).fill('const x = 1;'), '```'].join('\n');

describe('warmSuggestions', () => {
  let cache: MockProxy<WarmableCache>;
  let provider: MockProxy<LLMProvider>;

  beforeEach(() => {
    cache = mock<WarmableCache>();
    provider = mock<LLMProvider>();
    cache.remember.mockResolvedValue(undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  it('asks the model only for the suggestions that have no answer yet', async () => {
    cache.missing.mockResolvedValue(['Are you open to work?']);
    provider.chatStream.mockResolvedValue(streamOf(['Yes, ', 'open to offers.']));

    await warmSuggestions(cache, provider);

    expect(provider.chatStream).toHaveBeenCalledTimes(1);
    expect(provider.chatStream).toHaveBeenCalledWith('Are you open to work?', []);
    expect(cache.remember).toHaveBeenCalledWith('Are you open to work?', {
      answer: 'Yes, open to offers.',
      modelUsed: MODEL,
    });
  });

  it('spends nothing when every suggestion is already answered', async () => {
    cache.missing.mockResolvedValue([]);

    expect(await warmSuggestions(cache, provider)).toEqual({ warmed: 0, skipped: 0, failed: 0 });
    expect(provider.chatStream).not.toHaveBeenCalled();
  });

  it('does not keep an answer that turned into a code dump', async () => {
    cache.missing.mockResolvedValue(['What projects have you built?']);
    provider.chatStream.mockResolvedValue(streamOf([codeDump]));

    expect(await warmSuggestions(cache, provider)).toEqual({ warmed: 0, skipped: 1, failed: 0 });
    expect(cache.remember).not.toHaveBeenCalled();
  });

  it('carries on with the next suggestion when one fails', async () => {
    cache.missing.mockResolvedValue(['First?', 'Second?']);
    provider.chatStream
      .mockRejectedValueOnce(new Error('free models busy'))
      .mockResolvedValueOnce(streamOf(['Second answer.']));

    expect(await warmSuggestions(cache, provider)).toEqual({ warmed: 1, skipped: 0, failed: 1 });
    expect(cache.remember).toHaveBeenCalledWith('Second?', {
      answer: 'Second answer.',
      modelUsed: MODEL,
    });
  });
});
