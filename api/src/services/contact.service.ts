import { log } from '../log';
import type { ContactRepository } from '../ports/contactRepository';
import type { Mailer } from '../ports/mailer';
import type { ContactFormRequest } from '../validation/contact.schema';

export class ContactService {
  constructor(
    private readonly repository: ContactRepository,
    private readonly mailer: Mailer
  ) {}

  async submit(form: ContactFormRequest, ipHash: string): Promise<void> {
    await this.repository.save({ ...form, ipHash });
  }

  async notify(form: ContactFormRequest): Promise<void> {
    try {
      await this.mailer.sendContactNotification(form);
    } catch (error) {
      log.error('contact.notification_failed', error);
    }
  }
}
