import { describe, expect, it } from 'vitest';
import { CloudflareMailer, type EmailSender } from './cloudflareMailer';

const address = { from: 'contact@site.test', to: 'owner@site.test' };

const capturingSender = () => {
  const sent: Parameters<EmailSender['send']>[0][] = [];
  const sender: EmailSender = {
    send: async (message) => {
      sent.push(message);
      return { messageId: 'message-1' };
    },
  };
  return { sender, sent };
};

describe('CloudflareMailer', () => {
  it('sends the owner a notification that replies go back to the visitor', async () => {
    const { sender, sent } = capturingSender();

    await new CloudflareMailer(sender, address).sendContactNotification({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      message: 'Let us talk.',
    });

    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({
      from: { email: 'contact@site.test', name: 'LinuxCV Contact Form' },
      to: 'owner@site.test',
      replyTo: 'ada@example.com',
      subject: '📬 Нове повідомлення від Ada Lovelace',
    });
    expect(sent[0]?.text).toContain('Let us talk.');
    expect(sent[0]?.html).toContain('Let us talk.');
  });

  it('shows the subject the visitor wrote', async () => {
    const { sender, sent } = capturingSender();

    await new CloudflareMailer(sender, address).sendContactNotification({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      subject: 'A job\r\n<b>offer</b>',
      message: 'Hi',
    });

    expect(sent[0]?.subject).toBe('📬 Ada Lovelace: A job <b>offer</b>');
    expect(sent[0]?.text).toContain('Тема: A job');
    expect(sent[0]?.html).toContain('&lt;b&gt;offer&lt;/b&gt;');
  });

  it('escapes visitor input in the HTML body', async () => {
    const { sender, sent } = capturingSender();

    await new CloudflareMailer(sender, address).sendContactNotification({
      name: '<b>Mallory</b>',
      email: 'mallory@example.com',
      message: '<a href="https://phishing.example">Click me</a>',
    });

    expect(sent[0]?.html).not.toContain('<a href="https://phishing.example">');
    expect(sent[0]?.html).toContain('&lt;a href=&quot;https://phishing.example&quot;&gt;');
    expect(sent[0]?.html).toContain('&lt;b&gt;Mallory&lt;/b&gt;');
  });

  it('keeps the subject on one line when the name carries a newline', async () => {
    const { sender, sent } = capturingSender();

    await new CloudflareMailer(sender, address).sendContactNotification({
      name: 'Ada\r\nBcc: victim@example.com',
      email: 'ada@example.com',
      message: 'Hi',
    });

    expect(sent[0]?.subject).not.toMatch(/[\r\n]/);
  });
});
