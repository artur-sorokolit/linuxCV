import { describe, expect, it, vi } from 'vitest';
import type { ContactMessage, ContactRepository } from '../ports/contactRepository';
import type { Mailer } from '../ports/mailer';
import { ContactService } from './contact.service';

const form = { name: 'Ada Lovelace', email: 'ada@example.com', message: 'Hello' };

const recordingRepository = () => {
  const saved: ContactMessage[] = [];
  const repository: ContactRepository = {
    save: async (message) => {
      saved.push(message);
    },
  };
  return { repository, saved };
};

const mailerWith = (send: Mailer['sendContactNotification']): Mailer => ({
  sendContactNotification: send,
});

describe('ContactService', () => {
  it('stores the message with the hashed address', async () => {
    const { repository, saved } = recordingRepository();
    const service = new ContactService(
      repository,
      mailerWith(async () => undefined)
    );

    await service.submit(form, 'hash-1');

    expect(saved).toEqual([{ ...form, ipHash: 'hash-1' }]);
  });

  it('sends the notification for a stored message', async () => {
    const send = vi.fn<Mailer['sendContactNotification']>(async () => undefined);
    const service = new ContactService(recordingRepository().repository, mailerWith(send));

    await service.notify(form);

    expect(send).toHaveBeenCalledWith(form);
  });

  it('logs a failed notification instead of throwing', async () => {
    const failure = new Error('mail down');
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const service = new ContactService(
      recordingRepository().repository,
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
