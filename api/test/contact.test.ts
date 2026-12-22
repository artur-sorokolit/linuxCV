import { env } from 'cloudflare:workers';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { hashIp } from '../src/ipHash';
import { inSequence } from './inSequence';
import { request } from './request';

const CONTACT_LIMIT_PER_HOUR = 3;

const form = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  message: 'I would like to discuss a role.',
};

const storedContacts = (ipHash: string) =>
  env.DB.prepare('SELECT name, email, message, ip_hash, created_at FROM contacts WHERE ip_hash = ?')
    .bind(ipHash)
    .all();

const hashOf = (ip: string) => hashIp(env.IP_HASH_SALT, ip);

const deliveryOf = (ipHash: string) =>
  env.DB.prepare('SELECT delivery_status, delivery_error FROM contacts WHERE ip_hash = ?')
    .bind(ipHash)
    .first();

describe('POST /api/contact', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('stores the message with a hashed address and answers 201', async () => {
    const clientIp = crypto.randomUUID();

    const response = await request('/api/contact', { json: form, clientIp });

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ message: 'Form submitted successfully' });
    const { results } = await storedContacts(await hashOf(clientIp));
    expect(results).toEqual([
      {
        ...form,
        ip_hash: await hashOf(clientIp),
        created_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/),
      },
    ]);
  });

  it('stores the subject when the visitor writes one', async () => {
    const clientIp = crypto.randomUUID();

    const response = await request('/api/contact', {
      json: { ...form, subject: 'A job' },
      clientIp,
    });

    expect(response.status).toBe(201);
    const stored = await env.DB.prepare('SELECT subject FROM contacts WHERE ip_hash = ?')
      .bind(await hashOf(clientIp))
      .first();
    expect(stored).toEqual({ subject: 'A job' });
  });

  it('emails the owner from the contact address with the visitor as reply-to', async () => {
    const send = vi.spyOn(env.EMAIL, 'send');

    await request('/api/contact', { json: form });

    await vi.waitFor(() =>
      expect(send).toHaveBeenCalledWith(
        expect.objectContaining({
          from: { email: env.CONTACT_FROM, name: 'LinuxCV Contact Form' },
          to: env.CONTACT_TO,
          replyTo: form.email,
        })
      )
    );
  });

  it('still answers 201 when the email fails to send', async () => {
    const send = vi.spyOn(env.EMAIL, 'send').mockRejectedValue(new Error('mail down'));
    const failureLog = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const response = await request('/api/contact', { json: form });

    expect(response.status).toBe(201);
    await vi.waitFor(() => expect(failureLog).toHaveBeenCalled());
    expect(send).toHaveBeenCalled();
  });

  it('marks the stored message as sent once the email goes out', async () => {
    const clientIp = crypto.randomUUID();
    vi.spyOn(env.EMAIL, 'send').mockResolvedValue({ messageId: 'sent-1' });

    await request('/api/contact', { json: form, clientIp });

    await vi.waitFor(async () =>
      expect(await deliveryOf(await hashOf(clientIp))).toEqual({
        delivery_status: 'sent',
        delivery_error: null,
      })
    );
  });

  it('marks the stored message as failed with the reason when the email bounces', async () => {
    const clientIp = crypto.randomUUID();
    vi.spyOn(env.EMAIL, 'send').mockRejectedValue(new Error('mail down'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await request('/api/contact', { json: form, clientIp });

    await vi.waitFor(async () =>
      expect(await deliveryOf(await hashOf(clientIp))).toEqual({
        delivery_status: 'failed',
        delivery_error: 'mail down',
      })
    );
  });

  it('stores SQL injection text verbatim and leaves the table intact', async () => {
    const clientIp = crypto.randomUUID();
    const attack = {
      name: "Robert'); DROP TABLE contacts;--",
      email: 'ada@example.com',
      message: "' OR 1=1; DELETE FROM contacts WHERE '1'='1",
    };

    const response = await request('/api/contact', { json: attack, clientIp });

    expect(response.status).toBe(201);
    expect((await storedContacts(await hashOf(clientIp))).results).toEqual([
      expect.objectContaining({ name: attack.name, message: attack.message }),
    ]);
  });

  it('rejects an invalid form with a validation error', async () => {
    const response = await request('/api/contact', { json: { ...form, email: 'not-an-email' } });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      success: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('rejects a malformed JSON body with the error envelope', async () => {
    const response = await request('/api/contact', {
      text: '{"name":',
      headers: { 'content-type': 'application/json' },
    });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ success: false, error: { code: 'BAD_REQUEST' } });
  });

  it('allows three messages an hour from one address, then rate limits', async () => {
    const clientIp = crypto.randomUUID();

    const statuses = await inSequence(
      CONTACT_LIMIT_PER_HOUR + 1,
      async () => (await request('/api/contact', { json: form, clientIp })).status
    );

    expect(statuses).toEqual([201, 201, 201, 429]);
    expect((await storedContacts(await hashOf(clientIp))).results).toHaveLength(3);
  });

  it('keeps the limit exact under parallel submissions', async () => {
    const clientIp = crypto.randomUUID();

    const statuses = await Promise.all(
      Array.from(
        { length: 8 },
        async () => (await request('/api/contact', { json: form, clientIp })).status
      )
    );

    expect(statuses.filter((status) => status === 201)).toHaveLength(3);
    expect((await storedContacts(await hashOf(clientIp))).results).toHaveLength(3);
  });

  it('explains the rate limit in the error envelope', async () => {
    const clientIp = crypto.randomUUID();
    await Promise.all(
      Array.from({ length: CONTACT_LIMIT_PER_HOUR }, () =>
        request('/api/contact', { json: form, clientIp })
      )
    );

    const blocked = await request('/api/contact', { json: form, clientIp });

    expect(await blocked.json()).toEqual({
      success: false,
      error: { code: 'RATE_LIMITED', message: 'Too many submissions. Please try again later.' },
    });
  });
});
