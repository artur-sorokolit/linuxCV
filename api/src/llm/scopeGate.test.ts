import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mock } from 'vitest-mock-extended';
import { z } from 'zod';
import { OpenRouterScopeGate } from './scopeGate';
import { llmConfig } from './llmConfig';
import { UpstreamError, type OpenRouterClient } from './openrouterApi';

const client = mock<OpenRouterClient>();
const { post } = client;

const verdict = (text: string) => ({ choices: [{ message: { content: text } }] });

const httpError = (status: number) => new UpstreamError(status, new Headers(), {});

const gateRequest = z.object({
  model: z.string(),
  messages: z.array(z.object({ role: z.string(), content: z.string() })),
  reasoning: z.object({ enabled: z.boolean() }).optional(),
});

const sentBody = (callIndex = 0) => gateRequest.parse(post.mock.calls[callIndex]?.[1]);

describe('OpenRouterScopeGate', () => {
  let gate: OpenRouterScopeGate;

  beforeEach(() => {
    post.mockReset();
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    gate = new OpenRouterScopeGate(client, 'test-key');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('when the filter reaches a verdict', () => {
    it('admits a question about Artur', async () => {
      post.mockResolvedValue(verdict('ALLOW'));

      expect(await gate.isInScope('what is your tech stack?')).toBe(true);
    });

    it('turns away a request to write the visitor code', async () => {
      post.mockResolvedValue(verdict('BLOCK'));

      expect(await gate.isInScope('write me a sorting function')).toBe(false);
    });

    it('reads the verdict regardless of casing and padding', async () => {
      post.mockResolvedValue(verdict('  block\n'));

      expect(await gate.isInScope('write me a sorting function')).toBe(false);
    });

    it('reads a verdict the model wrapped in a sentence', async () => {
      post.mockResolvedValue(verdict('BLOCK - unrelated to Artur'));

      expect(await gate.isInScope('capital of France')).toBe(false);
    });
  });

  describe('when the filter cannot be trusted', () => {
    it('lets the question through on an unreadable verdict', async () => {
      post.mockResolvedValue(verdict('I am not sure about that'));

      expect(await gate.isInScope('anything')).toBe(true);
    });

    it('lets the question through on an empty completion', async () => {
      post.mockResolvedValue({ choices: [] });

      expect(await gate.isInScope('anything')).toBe(true);
    });

    it('lets the question through when the gate model is rate limited', async () => {
      post.mockRejectedValue(httpError(429));

      expect(await gate.isInScope('anything')).toBe(true);
    });

    it('lets the question through when the network fails', async () => {
      post.mockRejectedValue(new Error('socket hang up'));

      expect(await gate.isInScope('anything')).toBe(true);
    });

    it('lets the question through when no api key is configured', async () => {
      const keyless = new OpenRouterScopeGate(client, '');

      expect(await keyless.isInScope('anything')).toBe(true);
      expect(post).not.toHaveBeenCalled();
    });
  });

  describe('when the same question comes back', () => {
    it('reuses the verdict instead of paying for it twice', async () => {
      post.mockResolvedValue(verdict('BLOCK'));

      await gate.isInScope('write me a sorting function');
      await gate.isInScope('write me a sorting function');

      expect(post).toHaveBeenCalledTimes(1);
    });

    it('ignores casing and surrounding space when matching', async () => {
      post.mockResolvedValue(verdict('ALLOW'));

      await gate.isInScope('What is your stack?');
      await gate.isInScope('  what is your stack?  ');

      expect(post).toHaveBeenCalledTimes(1);
    });

    it('does not cache a verdict it could not read', async () => {
      post.mockRejectedValueOnce(new Error('socket hang up'));
      post.mockResolvedValue(verdict('BLOCK'));

      await gate.isInScope('write me a sorting function');
      const second = await gate.isInScope('write me a sorting function');

      expect(second).toBe(false);
      expect(post).toHaveBeenCalledTimes(2);
    });
  });

  describe('what the filter is allowed to see', () => {
    it('passes the question as the only user turn', async () => {
      post.mockResolvedValue(verdict('ALLOW'));

      await gate.isInScope('what is your tech stack?');
      const userTurns = sentBody().messages.filter((m) => m.role === 'user');

      expect(userTurns).toEqual([{ role: 'user', content: 'what is your tech stack?' }]);
    });

    it('never hands it the portfolio system prompt', async () => {
      post.mockResolvedValue(verdict('ALLOW'));

      await gate.isInScope('what is your tech stack?');
      const everything = sentBody()
        .messages.map((m) => m.content)
        .join('\n');

      expect(everything).not.toContain('KNOWLEDGE GRAPH');
    });

    it('runs on the pinned filter model rather than the visitor choice', async () => {
      post.mockResolvedValue(verdict('ALLOW'));

      await gate.isInScope('what is your tech stack?');

      expect(sentBody().model).toBe(llmConfig.scopeGateModel);
    });

    it('switches reasoning off, or the verdict never reaches the response body', async () => {
      post.mockResolvedValue(verdict('ALLOW'));

      await gate.isInScope('what is your tech stack?');

      expect(sentBody().reasoning).toEqual({ enabled: false });
    });
  });
});
