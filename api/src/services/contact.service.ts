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

  async notify({ id, subject, ...form }: StoredContact): Promise<DeliveryOutcome> {
    const outcome = await this.send(subject ? { ...form, subject } : form);
    await this.record(id, outcome);
    return outcome;
  }

  private async record(id: number, outcome: DeliveryOutcome): Promise<void> {
    try {
      await this.repository.recordDelivery(id, outcome);
    } catch (error) {
      log.error('contact.delivery_not_recorded', error, { contactId: id });
    }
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
