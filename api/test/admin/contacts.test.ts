import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { adminRequest } from './adminRequest';
import { clearAdminData, seedContact } from './seed';

const deliveryOf = (id: number) =>
  env.DB.prepare('SELECT delivery_status, delivery_error FROM contacts WHERE id = ?')
    .bind(id)
    .first();

describe('admin contact emails', () => {
  beforeEach(async () => {
    await clearAdminData();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists every message with whether its email reached the inbox', async () => {
    await seedContact({ name: 'Ada', email: 'ada@example.com', message: 'Let us talk' });
    await seedContact({
      name: 'Grace',
      email: 'grace@example.com',
      message: 'Job offer',
      deliveryStatus: 'failed',
      deliveryError: 'destination rejected',
    });

    const page = await (await adminRequest('/contacts')).text();

    expect(page).toContain('Let us talk');
    expect(page).toContain('Job offer');
    expect(page).toContain('destination rejected');
    expect(page).toContain('mailto:grace@example.com');
  });

  it('resends a failed email and marks it as sent', async () => {
    const id = await seedContact({
      name: 'Grace',
      email: 'grace@example.com',
      message: 'Job offer',
      deliveryStatus: 'failed',
      deliveryError: 'destination rejected',
    });
    const send = vi.spyOn(env.EMAIL, 'send').mockResolvedValue({ messageId: 'resent-1' });

    const response = await adminRequest(`/contacts/${id}/resend`, { form: {} });

    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/contacts');
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ replyTo: 'grace@example.com' }));
    expect(await deliveryOf(id)).toEqual({ delivery_status: 'sent', delivery_error: null });
  });

  it('keeps the failure reason when the resend fails again', async () => {
    const id = await seedContact({
      name: 'Grace',
      email: 'grace@example.com',
      message: 'Job offer',
      deliveryStatus: 'failed',
    });
    vi.spyOn(env.EMAIL, 'send').mockRejectedValue(new Error('still down'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await adminRequest(`/contacts/${id}/resend`, { form: {} });

    expect(await deliveryOf(id)).toEqual({
      delivery_status: 'failed',
      delivery_error: 'still down',
    });
  });

  it('answers 404 when resending a message that does not exist', async () => {
    const response = await adminRequest('/contacts/999999/resend', { form: {} });

    expect(response.status).toBe(404);
  });
});
