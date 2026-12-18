import { describe, expect, it, vi } from 'vitest';
import type { ContactMessage, ContactRepository } from '../ports/contactRepository';
import type { Mailer } from '../ports/mailer';
import { ContactService } from './contact.service';

const form = { name: 'Ada Lovelace', email: 'ada@example.com', message: 'Hello' };

const repositoryAccepting = (accepted: boolean) => {
  const saved: ContactMessage[] = [];
  const repository: ContactRepository = {
    saveWithinLimit: async (message) => {
      saved.push(message);
      return accepted;
    },
  };
  return { repository, saved };
};

const mailerWith = (send: Mailer['sendContactNotification']): Mailer => ({
  sendContactNotification: send,
});

describe('ContactService', () => {
  it('stores the message with the hashed address under the hourly limit', async () => {
    const { repository, saved } = repositoryAccepting(true);
    const service = new ContactService(
      repository,
      mailerWith(async () => undefined)
    );

    await service.submit(form, 'hash-1');

    expect(saved).toEqual([{ ...form, ipHash: 'hash-1', limitPerHour: 3 }]);
  });

  it('refuses a fourth message within the hour', async () => {
    const { repository } = repositoryAccepting(false);
    const service = new ContactService(
      repository,
      mailerWith(async () => undefined)
    );

    await expect(service.submit(form, 'hash-1')).rejects.toMatchObject({
      status: 429,
      code: 'RATE_LIMITED',
      message: 'Too many submissions. Please try again later.',
    });
  });

  it('sends the notification for a stored message', async () => {
    const send = vi.fn<Mailer['sendContactNotification']>(async () => undefined);
    const service = new ContactService(repositoryAccepting(true).repository, mailerWith(send));

    await service.notify(form);

    expect(send).toHaveBeenCalledWith(form);
  });

  it('logs a failed notification instead of throwing', async () => {
    const failure = new Error('mail down');
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const service = new ContactService(
      repositoryAccepting(true).repository,
      mailerWith(async () => {
        throw failure;
      })
    );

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
