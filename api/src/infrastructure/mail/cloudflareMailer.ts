import { escapeHtml } from '../../escapeHtml';
import type { Mailer } from '../../ports/mailer';
import type { ContactFormRequest } from '../../validation/contact.schema';
import { contactEmailHtml } from './contactEmailHtml';

export interface EmailSender {
  send(message: EmailMessageBuilder): Promise<EmailSendResult>;
}

export interface ContactAddresses {
  from: string;
  to: string;
}

const SENDER_NAME = 'LinuxCV Contact Form';

const singleLine = (value: string): string => value.replace(/[\r\n]+/g, ' ');

export class CloudflareMailer implements Mailer {
  constructor(
    private readonly sender: EmailSender,
    private readonly addresses: ContactAddresses
  ) {}

  async sendContactNotification(form: ContactFormRequest): Promise<void> {
    await this.sender.send({
      from: { email: this.addresses.from, name: SENDER_NAME },
      to: this.addresses.to,
      replyTo: form.email,
      subject: `📬 Нове повідомлення від ${singleLine(form.name)}`,
      text: `Ім'я: ${form.name}\nEmail: ${form.email}\n\n${form.message}`,
      html: contactEmailHtml({
        name: escapeHtml(form.name),
        email: escapeHtml(form.email),
        message: escapeHtml(form.message),
      }),
    });
  }
}
