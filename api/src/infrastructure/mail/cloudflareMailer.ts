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

const emailSubject = ({ name, subject }: ContactFormRequest): string =>
  singleLine(subject ? `📬 ${name}: ${subject}` : `📬 Нове повідомлення від ${name}`);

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
      subject: emailSubject(form),
      text: [
        `Ім'я: ${form.name}`,
        `Email: ${form.email}`,
        ...(form.subject ? [`Тема: ${form.subject}`] : []),
        '',
        form.message,
      ].join('\n'),
      html: contactEmailHtml({
        name: escapeHtml(form.name),
        email: escapeHtml(form.email),
        subject: form.subject && escapeHtml(form.subject),
        message: escapeHtml(form.message),
      }),
    });
  }
}
