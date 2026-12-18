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

  it('stores the message with the hashed address', async () => {
    await service.submit(form, 'hash-1');

    expect(repository.save).toHaveBeenCalledWith({ ...form, ipHash: 'hash-1' });
  });

  it('sends the notification for a stored message', async () => {
    await service.notify(form);

    expect(mailer.sendContactNotification).toHaveBeenCalledWith(form);
  });

  it('logs a failed notification instead of throwing', async () => {
    mailer.sendContactNotification.mockRejectedValue(new Error('mail down'));
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(service.notify(form)).resolves.toBeUndefined();
    expect(logged).toHaveBeenCalledWith(
      expect.objectContaining({
        event: 'contact.notification_failed',
        errorMessage: 'mail down',
      })
    );
    logged.mockRestore();
  });
});
