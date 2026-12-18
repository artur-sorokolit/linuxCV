import { llmConfig } from './llmConfig';
import { CHAT_COMPLETIONS_URL, completionContent, type OpenRouterClient } from './openrouterApi';

const GATE_TIMEOUT_MS = 8_000;
const GATE_MAX_TOKENS = 20;
const MAX_CACHED_VERDICTS = 500;
const ANSWER_WITHOUT_THINKING = { enabled: false };

type Verdict = 'allow' | 'block' | 'undecided';

const LENIENT_FILTER_PROMPT = `You decide whether a message belongs in a chat about Artur Sorokolit, a software engineer, on his personal portfolio site.

Reply with exactly one word: ALLOW or BLOCK.

ALLOW anything about Artur or the site: his experience, skills, projects, education, contacts, availability, salary, relocation, working with him, plus greetings and small talk.

BLOCK only when the message clearly wants something unrelated to Artur, such as writing or debugging the visitor's own code, programming tutorials, homework, or general knowledge questions.

When in doubt, answer ALLOW.`;

export interface ScopeGate {
  isInScope(question: string): Promise<boolean>;
}

export class OpenRouterScopeGate implements ScopeGate {
  private readonly verdicts = new Map<string, boolean>();

  constructor(
    private readonly client: OpenRouterClient,
    private readonly apiKey?: string
  ) {}

  async isInScope(question: string): Promise<boolean> {
    if (!this.apiKey) {
      return true;
    }

    const key = question.trim().toLowerCase();
    const cached = this.verdicts.get(key);
    if (cached !== undefined) {
      return cached;
    }

    const verdict = await this.askFilter(question, this.apiKey);
    if (verdict === 'undecided') {
      return true;
    }

    const inScope = verdict === 'allow';
    this.remember(key, inScope);
    return inScope;
  }

  private remember(key: string, verdict: boolean): void {
    if (this.verdicts.size >= MAX_CACHED_VERDICTS) {
      const oldest = this.verdicts.keys().next().value;
      if (oldest !== undefined) {
        this.verdicts.delete(oldest);
      }
    }
    this.verdicts.set(key, verdict);
  }

  private async askFilter(question: string, apiKey: string): Promise<Verdict> {
    try {
      const body = await this.client.post(
        CHAT_COMPLETIONS_URL,
        {
          model: llmConfig.scopeGateModel,
          messages: [
            { role: 'system', content: LENIENT_FILTER_PROMPT },
            { role: 'user', content: question },
          ],
          temperature: 0,
          max_tokens: GATE_MAX_TOKENS,
          reasoning: ANSWER_WITHOUT_THINKING,
        },
        { apiKey, timeoutMs: GATE_TIMEOUT_MS }
      );

      const verdict = completionContent(body)?.trim().toUpperCase();
      if (verdict?.startsWith('BLOCK')) {
        return 'block';
      }
      return verdict?.startsWith('ALLOW') ? 'allow' : 'undecided';
    } catch (error: unknown) {
      console.warn(
        `Scope gate unavailable, letting the question through: ${error instanceof Error ? error.message : String(error)}`
      );
      return 'undecided';
    }
  }
}
