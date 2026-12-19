export type ChatStreamEvent =
  | { type: 'delta'; text: string }
  | { type: 'replace'; text: string }
  | { type: 'done'; status: 'ok' | 'refused' | 'error'; modelUsed: string }
  | { type: 'error'; message: string; code?: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const toEvent = (name: string, data: string): ChatStreamEvent | null => {
  let body: unknown;
  try {
    body = JSON.parse(data);
  } catch {
    return null;
  }
  if (!isRecord(body)) {
    return null;
  }

  switch (name) {
    case 'delta':
      return typeof body.text === 'string' ? { type: 'delta', text: body.text } : null;
    case 'replace':
      return typeof body.text === 'string' ? { type: 'replace', text: body.text } : null;
    case 'done':
      return body.status === 'ok' || body.status === 'refused' || body.status === 'error'
        ? {
            type: 'done',
            status: body.status,
            modelUsed: typeof body.modelUsed === 'string' ? body.modelUsed : '',
          }
        : null;
    case 'error':
      return typeof body.message === 'string'
        ? {
            type: 'error',
            message: body.message,
            ...(typeof body.code === 'string' ? { code: body.code } : {}),
          }
        : null;
    default:
      return null;
  }
};

export async function* chatStreamEvents(
  body: ReadableStream<Uint8Array>
): AsyncGenerator<ChatStreamEvent> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let eventName = '';
  let dataLines: string[] = [];

  const dispatch = (): ChatStreamEvent | null => {
    const event =
      dataLines.length > 0 ? toEvent(eventName || 'message', dataLines.join('\n')) : null;
    eventName = '';
    dataLines = [];
    return event;
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        const tail = buffer.replace(/\r$/, '');
        if (tail.startsWith('data:')) {
          dataLines.push(tail.slice('data:'.length).replace(/^ /, ''));
        }
        const last = dispatch();
        if (last) {
          yield last;
        }
        return;
      }

      buffer += decoder.decode(value, { stream: true });
      let newline = buffer.indexOf('\n');
      while (newline !== -1) {
        const line = buffer.slice(0, newline).replace(/\r$/, '');
        buffer = buffer.slice(newline + 1);

        if (line === '') {
          const event = dispatch();
          if (event) {
            yield event;
          }
        } else if (line.startsWith('event:')) {
          eventName = line.slice('event:'.length).trim();
        } else if (line.startsWith('data:')) {
          dataLines.push(line.slice('data:'.length).replace(/^ /, ''));
        }

        newline = buffer.indexOf('\n');
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}
