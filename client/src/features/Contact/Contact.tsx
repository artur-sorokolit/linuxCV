import { useState, type FormEvent } from 'react';
import { useI18n } from '@/i18n/I18nContext';
import { LINKS } from '@/shared/constants/links';
import { finishPrompt, tabStorage } from '@/ui/ContactPrompt/contactPrompt';
import { ProfileLinks } from '@/ui/ProfileLinks/ProfileLinks';
import { ContactField } from './ContactField';
import { sendContactForm, type ContactForm } from './contactApi';
import './Contact.css';

const emptyForm: ContactForm = { name: '', email: '', subject: '', message: '' };

const maxLengths = { name: 100, email: 254, subject: 200, message: 5000 } satisfies Record<
  keyof ContactForm,
  number
>;

const Contact = () => {
  const { t } = useI18n();
  const [form, setForm] = useState(emptyForm);
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const isSending = status === 'sending';

  const change = (field: keyof ContactForm) => (value: string) =>
    setForm((current) => ({ ...current, [field]: value }));

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setStatus('sending');
    if (await sendContactForm(form)) {
      finishPrompt(tabStorage());
      setForm(emptyForm);
      setStatus('success');
      return;
    }
    setStatus('error');
  };

  return (
    <form className="contact" onSubmit={submit}>
      <div className="contact__field">
        <span className="contact__label">{t.contact.to}</span>
        <a className="contact__address" href={LINKS.email}>
          {LINKS.emailAddress}
        </a>
      </div>
      <ContactField
        label={t.contact.name}
        name="name"
        placeholder={t.contact.namePlaceholder}
        autoComplete="name"
        maxLength={maxLengths.name}
        required
        value={form.name}
        onChange={change('name')}
      />
      <ContactField
        label={t.contact.from}
        name="email"
        type="email"
        placeholder={t.contact.fromPlaceholder}
        autoComplete="email"
        maxLength={maxLengths.email}
        required
        value={form.email}
        onChange={change('email')}
      />
      <ContactField
        label={t.contact.subject}
        name="subject"
        placeholder={t.contact.subjectPlaceholder}
        maxLength={maxLengths.subject}
        value={form.subject}
        onChange={change('subject')}
      />
      <textarea
        className="contact__message"
        name="message"
        aria-label={t.contact.message}
        placeholder={t.contact.messagePlaceholder}
        maxLength={maxLengths.message}
        required
        value={form.message}
        onChange={(event) => change('message')(event.target.value)}
      />
      <footer className="contact__footer">
        <ProfileLinks />
        <button type="submit" className="contact__send" disabled={isSending}>
          {isSending ? t.contact.sending : `${t.contact.send} ›`}
        </button>
      </footer>
      <p className={`contact__status contact__status--${status}`} role="status">
        {status === 'success' && t.contact.success}
        {status === 'error' && t.contact.error}
      </p>
    </form>
  );
};

export default Contact;
