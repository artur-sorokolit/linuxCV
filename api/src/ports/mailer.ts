import type { ContactFormRequest } from '../validation/contact.schema';

export interface Mailer {
  sendContactNotification(form: ContactFormRequest): Promise<void>;
}
