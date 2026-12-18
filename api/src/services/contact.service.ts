import { httpError } from '../httpError';
import { log } from '../log';
import type { ContactRepository } from '../ports/contactRepository';
import type { Mailer } from '../ports/mailer';
import type { ContactFormRequest } from '../validation/contact.schema';

const CONTACT_LIMIT_PER_HOUR = 3;

export class ContactService {
  constructor(
    private readonly repository: ContactRepository,
    private readonly mailer: Mailer
  ) {}

  async submit(form: ContactFormRequest, ipHash: string): Promise<void> {
    const saved = await this.repository.saveWithinLimit({
      ...form,
      ipHash,
      limitPerHour: CONTACT_LIMIT_PER_HOUR,
    });
    if (!saved) {
      throw httpError(429, 'RATE_LIMITED', 'Too many submissions. Please try again later.');
    }
  }

  async notify(form: ContactFormRequest): Promise<void> {
    try {
      await this.mailer.sendContactNotification(form);
    } catch (error) {
      log.error('contact.notification_failed', error);
    }
  }
}
