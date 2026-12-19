import { describe, expect, it } from 'vitest';
import { chatStreamEvents, type ChatStreamEvent } from './streamEvents';

const block = (event: string, data: unknown) =>
  `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

const streamOf = (chunks: string[]): ReadableStream<Uint8Array> => {
  const encoder = new TextEncoder();
  return new ReadableStream({
    start(controller) {
      chunks.forEach((chunk) => controller.enqueue(encoder.encode(chunk)));
      controller.close();
    },
  });
};

const collect = async (chunks: string[]): Promise<ChatStreamEvent[]> => {
  const events: ChatStreamEvent[] = [];
  for await (const event of chatStreamEvents(streamOf(chunks))) {
    events.push(event);
  }
  return events;
};

describe('chatStreamEvents', () => {
  it('yields deltas in the order they arrived', async () => {
    const events = await collect([
      block('delta', { text: 'Artur ' }),
      block('delta', { text: 'builds ' }),
      block('delta', { text: 'web apps.' }),
    ]);

    expect(events).toEqual([
      { type: 'delta', text: 'Artur ' },
      { type: 'delta', text: 'builds ' },
      { type: 'delta', text: 'web apps.' },
    ]);
  });

  it('reads a frame split across transport chunks', async () => {
    const whole = block('delta', { text: 'split across chunks' });
    const events = await collect([whole.slice(0, 11), whole.slice(11, 31), whole.slice(31)]);

    expect(events).toEqual([{ type: 'delta', text: 'split across chunks' }]);
  });

  it('reads several frames delivered in one chunk', async () => {
    const events = await collect([
      `${block('delta', { text: 'one ' })}${block('delta', { text: 'two' })}`,
    ]);

    expect(events).toEqual([
      { type: 'delta', text: 'one ' },
      { type: 'delta', text: 'two' },
    ]);
  });

  it('accepts CRLF line endings', async () => {
    const events = await collect([block('delta', { text: 'windows' }).replace(/\n/g, '\r\n')]);

    expect(events).toEqual([{ type: 'delta', text: 'windows' }]);
  });

  it('ignores heartbeat comments between frames', async () => {
    const events = await collect([': ping\n\n', block('delta', { text: 'still here' })]);

    expect(events).toEqual([{ type: 'delta', text: 'still here' }]);
  });

  it('reports a replacement of the answer', async () => {
    const events = await collect([block('replace', { text: 'I only talk about Artur.' })]);

    expect(events).toEqual([{ type: 'replace', text: 'I only talk about Artur.' }]);
  });

  it('reports how the turn ended', async () => {
    const events = await collect([block('done', { status: 'ok', modelUsed: 'vendor/model:free' })]);

    expect(events).toEqual([{ type: 'done', status: 'ok', modelUsed: 'vendor/model:free' }]);
  });

  it('reports a failure the server sent inside the stream', async () => {
    const events = await collect([
      block('error', { message: 'Internal Server Error', code: 'INTERNAL_ERROR' }),
    ]);

    expect(events).toEqual([
      { type: 'error', message: 'Internal Server Error', code: 'INTERNAL_ERROR' },
    ]);
  });

  it('joins multi-line data before parsing', async () => {
    const events = await collect(['event: delta\ndata: {"text":\ndata: "joined"}\n\n']);

    expect(events).toEqual([{ type: 'delta', text: 'joined' }]);
  });

  it('skips malformed payloads instead of breaking the stream', async () => {
    const events = await collect([
      'event: delta\ndata: {broken\n\n',
      block('delta', { text: 'ok' }),
    ]);

    expect(events).toEqual([{ type: 'delta', text: 'ok' }]);
  });

  it('skips events it does not know', async () => {
    const events = await collect([
      block('mystery', { text: 'ignored' }),
      block('delta', { text: 'ok' }),
    ]);

    expect(events).toEqual([{ type: 'delta', text: 'ok' }]);
  });

  it('finishes quietly when the connection closes without a done event', async () => {
    const events = await collect([block('delta', { text: 'cut off' })]);

    expect(events).toEqual([{ type: 'delta', text: 'cut off' }]);
  });
});
