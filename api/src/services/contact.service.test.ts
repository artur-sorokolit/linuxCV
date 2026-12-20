import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mock, type MockProxy } from 'vitest-mock-extended';
import type { ContactRepository } from '../ports/contactRepository';
import type { Mailer } from '../ports/mailer';
import { ContactService } from './contact.service';

const form = { name: 'Ada Lovelace', email: 'ada@example.com', message: 'Hello' };

describe('ContactService', () => {
  let repository: MockProxy<ContactRepository>;
  let mailer: MockProxy<Mailer>;
  let service: ContactService;

  beforeEach(() => {
    repository = mock<ContactRepository>();
    mailer = mock<Mailer>();
    service = new ContactService(repository, mailer);
  });

  it('stores the message with the hashed address and returns its id', async () => {
    repository.save.mockResolvedValue(7);

    const id = await service.submit(form, 'hash-1');

    expect(repository.save).toHaveBeenCalledWith({ ...form, ipHash: 'hash-1' });
    expect(id).toBe(7);
  });

  it('sends the notification and records the message as sent', async () => {
    await service.notify({ id: 7, ...form });

    expect(mailer.sendContactNotification).toHaveBeenCalledWith(form);
    expect(repository.recordDelivery).toHaveBeenCalledWith(7, { status: 'sent', error: null });
  });

  it('records the failure reason when the notification cannot be sent', async () => {
    mailer.sendContactNotification.mockRejectedValue(new Error('mail down'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const outcome = await service.notify({ id: 7, ...form });

    expect(outcome).toEqual({ status: 'failed', error: 'mail down' });
    expect(repository.recordDelivery).toHaveBeenCalledWith(7, {
      status: 'failed',
      error: 'mail down',
    });
  });

  it('logs instead of throwing when the delivery outcome cannot be saved', async () => {
    repository.recordDelivery.mockRejectedValue(new Error('d1 down'));
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(service.notify({ id: 7, ...form })).resolves.toEqual({
      status: 'sent',
      error: null,
    });
    expect(logged).toHaveBeenCalledWith(
      expect.objectContaining({ event: 'contact.delivery_not_recorded', errorMessage: 'd1 down' })
    );
    logged.mockRestore();
  });

  it('logs a failed notification instead of throwing', async () => {
    mailer.sendContactNotification.mockRejectedValue(new Error('mail down'));
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(service.notify({ id: 7, ...form })).resolves.toEqual({
      status: 'failed',
      error: 'mail down',
    });
    expect(logged).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'contact.notification_failed',
        errorMessage: 'mail down',
      })
    );
    logged.mockRestore();
  });
});
