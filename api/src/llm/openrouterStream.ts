import { z } from 'zod';

const frameSchema = z.object({
  choices: z
    .array(
      z.object({
        delta: z.object({ content: z.string().nullish() }).optional(),
      })
    )
    .optional(),
  error: z.object({ message: z.string().optional() }).loose().optional(),
});

const DONE = Symbol('done');

const parseFrame = (payload: string): string | typeof DONE | undefined => {
  if (payload === '[DONE]') {
    return DONE;
  }

  let body: unknown;
  try {
    body = JSON.parse(payload);
  } catch {
    return undefined;
  }

  const frame = frameSchema.safeParse(body);
  if (!frame.success) {
    return undefined;
  }

  if (frame.data.error) {
    throw new Error(frame.data.error.message ?? 'OpenRouter stream failed');
  }

  return frame.data.choices?.[0]?.delta?.content ?? undefined;
};

const lineDelta = (line: string): string | typeof DONE | undefined => {
  if (!line.startsWith('data:')) {
    return undefined;
  }
  return parseFrame(line.slice('data:'.length).trim());
};

export async function* completionDeltas(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        return;
      }

      buffer += decoder.decode(value, { stream: true });
      let newline = buffer.indexOf('\n');
      while (newline !== -1) {
        const line = buffer.slice(0, newline).replace(/\r$/, '');
        buffer = buffer.slice(newline + 1);

        const delta = lineDelta(line);
        if (delta === DONE) {
          return;
        }
        if (delta) {
          yield delta;
        }

        newline = buffer.indexOf('\n');
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}
