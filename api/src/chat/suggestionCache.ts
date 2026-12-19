import type { AnswerStore, StoredAnswer } from '../ports/answerStore';
import { sha256Hex } from '../sha256Hex';

const normalize = (question: string): string =>
  question.trim().replace(/\s+/g, ' ').toLocaleLowerCase();

export class SuggestionCache {
  private readonly known: Map<string, string>;

  constructor(
    private readonly store: AnswerStore,
    suggestions: readonly string[],
    private readonly promptVersion: string
  ) {
    this.known = new Map(suggestions.map((suggestion) => [normalize(suggestion), suggestion]));
  }

  covers(question: string): boolean {
    return this.known.has(normalize(question));
  }

  async find(question: string): Promise<StoredAnswer | undefined> {
    if (!this.covers(question)) {
      return undefined;
    }
    const stored = await this.store.find(await this.keyOf(question));
    return stored && { answer: stored.answer, modelUsed: stored.modelUsed };
  }

  async remember(question: string, answer: StoredAnswer): Promise<void> {
    const suggestion = this.known.get(normalize(question));
    if (suggestion === undefined) {
      return;
    }
    await this.store.save({ key: await this.keyOf(suggestion), question: suggestion, ...answer });
  }

  async missing(): Promise<string[]> {
    const suggestions = [...this.known.values()];
    const answers = await Promise.all(suggestions.map((suggestion) => this.find(suggestion)));
    return suggestions.filter((_, index) => answers[index] === undefined);
  }

  private keyOf(question: string): Promise<string> {
    return sha256Hex(`${this.promptVersion}\u0000${normalize(question)}`);
  }
}
