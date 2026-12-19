import { describe, expect, it } from 'vitest';
import { completionDeltas } from './openrouterStream';

const frame = (content: string) =>
  `data: ${JSON.stringify({ choices: [{ delta: { content } }] })}\n\n`;

const streamOf = (chunks: string[]): ReadableStream<Uint8Array> => {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(encoder.encode(chunk)));
      controller.close();
    },
  });
};

const collect = async (chunks: string[]): Promise<string[]> => {
  const deltas: string[] = [];
  for await (const delta of completionDeltas(streamOf(chunks))) {
    deltas.push(delta);
  }
  return deltas;
};

describe('completionDeltas', () => {
  it('yields the text of every delta in the order it arrived', async () => {
    const deltas = await collect([frame('Artur '), frame('builds '), frame('web apps.')]);

    expect(deltas).toEqual(['Artur ', 'builds ', 'web apps.']);
  });

  it('reads a frame split across transport chunks', async () => {
    const whole = frame('split across chunks');
    const deltas = await collect([whole.slice(0, 9), whole.slice(9, 31), whole.slice(31)]);

    expect(deltas).toEqual(['split across chunks']);
  });

  it('reads several frames delivered in one chunk', async () => {
    const deltas = await collect([`${frame('one ')}${frame('two')}`]);

    expect(deltas).toEqual(['one ', 'two']);
  });

  it('accepts CRLF line endings', async () => {
    const deltas = await collect([frame('windows').replace(/\n/g, '\r\n')]);

    expect(deltas).toEqual(['windows']);
  });

  it('ignores keep-alive comments between frames', async () => {
    const deltas = await collect([': OPENROUTER PROCESSING\n\n', frame('still here')]);

    expect(deltas).toEqual(['still here']);
  });

  it('skips deltas that carry only reasoning', async () => {
    const reasoning = `data: ${JSON.stringify({ choices: [{ delta: { reasoning: 'thinking' } }] })}\n\n`;
    const deltas = await collect([reasoning, frame('the answer')]);

    expect(deltas).toEqual(['the answer']);
  });

  it('stops at the done marker and ignores what follows it', async () => {
    const deltas = await collect([frame('final'), 'data: [DONE]\n\n', frame('too late')]);

    expect(deltas).toEqual(['final']);
  });

  it('ends quietly when the connection closes without a done marker', async () => {
    const deltas = await collect([frame('cut off')]);

    expect(deltas).toEqual(['cut off']);
  });

  it('reports the upstream message when the stream carries an error frame', async () => {
    const failed = `data: ${JSON.stringify({ error: { message: 'provider exploded' } })}\n\n`;

    await expect(collect([frame('partial'), failed])).rejects.toThrow('provider exploded');
  });

  it('skips a frame that is not valid json instead of failing the whole answer', async () => {
    const deltas = await collect(['data: {not json\n\n', frame('recovered')]);

    expect(deltas).toEqual(['recovered']);
  });
});
