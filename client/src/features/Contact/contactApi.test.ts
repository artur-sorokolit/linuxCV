import { afterEach, describe, expect, it, vi } from 'vitest';
import { sendContactForm } from './contactApi';

const form = { name: 'Ada', email: 'ada@example.com', subject: '', message: 'Hello' };

const serverAnswering = (answer: Promise<Response>) => {
  const fetchMock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(() => answer);
  vi.stubGlobal('fetch', fetchMock);
  return () => JSON.parse(String(fetchMock.mock.calls[0][1].body));
};

describe('sendContactForm', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('sends the subject only when the visitor wrote one', async () => {
    const sentWithout = serverAnswering(Promise.resolve(new Response(null, { status: 201 })));
    expect(await sendContactForm({ ...form, subject: '  ' })).toBe(true);
    expect(sentWithout()).toEqual({ name: 'Ada', email: 'ada@example.com', message: 'Hello' });

    const sentWith = serverAnswering(Promise.resolve(new Response(null, { status: 201 })));
    await sendContactForm({ ...form, subject: 'A job' });
    expect(sentWith().subject).toBe('A job');
  });

  it('reports a rejected or lost message as not sent', async () => {
    serverAnswering(Promise.resolve(new Response(null, { status: 429 })));
    expect(await sendContactForm(form)).toBe(false);
    serverAnswering(Promise.reject(new TypeError('offline')));
    expect(await sendContactForm(form)).toBe(false);
  });
});
