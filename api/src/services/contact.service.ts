import { log } from '../log';
import type { ContactRepository, DeliveryOutcome, StoredContact } from '../ports/contactRepository';
import type { Mailer } from '../ports/mailer';
import type { ContactFormRequest } from '../validation/contact.schema';

export class ContactService {
  constructor(
    private readonly repository: ContactRepository,
    private readonly mailer: Mailer
  ) {}

  async submit(form: ContactFormRequest, ipHash: string): Promise<number> {
    return this.repository.save({ ...form, ipHash });
  }

  async notify({ id, ...form }: StoredContact): Promise<DeliveryOutcome> {
    const outcome = await this.send(form);
    await this.repository.recordDelivery(id, outcome);
    return outcome;
  }

  private async send(form: ContactFormRequest): Promise<DeliveryOutcome> {
    try {
      await this.mailer.sendContactNotification(form);
      return { status: 'sent', error: null };
    } catch (error) {
      log.error('contact.notification_failed', error);
      return { status: 'failed', error: error instanceof Error ? error.message : String(error) };
    }
  }
}
