import { describeFailure, log } from '../log';
import type { StoredAnswer } from '../ports/answerStore';
import type { LLMProvider } from './chatTypes';
import { CodeFenceFilter } from './streamFilter';
import type { SuggestionCache } from './suggestionCache';

export type WarmableCache = Pick<SuggestionCache, 'missing' | 'remember'>;

export interface WarmTally {
  warmed: number;
  skipped: number;
  failed: number;
}

type Outcome = keyof WarmTally;

const fullAnswer = async (
  provider: LLMProvider,
  question: string
): Promise<StoredAnswer | undefined> => {
  const stream = await provider.chatStream(question, []);
  const filter = new CodeFenceFilter();
  let answer = '';
  for await (const delta of stream.text) {
    const accepted = filter.feed(delta);
    if (accepted.refused) {
      return undefined;
    }
    answer += accepted.text;
  }
  const tail = filter.finish();
  return tail.refused ? undefined : { answer: answer + tail.text, modelUsed: stream.modelUsed };
};

const warmOne = async (
  cache: WarmableCache,
  provider: LLMProvider,
  question: string
): Promise<Outcome> => {
  try {
    const answer = await fullAnswer(provider, question);
    if (!answer) {
      return 'skipped';
    }
    await cache.remember(question, answer);
    return 'warmed';
  } catch (error: unknown) {
    log.warn('housekeeping.suggestion_not_warmed', { question, ...describeFailure(error) });
    return 'failed';
  }
};

export const warmSuggestions = async (
  cache: WarmableCache,
  provider: LLMProvider
): Promise<WarmTally> => {
  const missing = await cache.missing();
  return missing.reduce<Promise<WarmTally>>(
    async (done, question) => {
      const tally = await done;
      const outcome = await warmOne(cache, provider, question);
      return { ...tally, [outcome]: tally[outcome] + 1 };
    },
    Promise.resolve({ warmed: 0, skipped: 0, failed: 0 })
  );
};
