import { useState } from 'react';
import { useI18n } from '@/i18n/I18nContext';
import './Contact.css';
import { LINKS } from '@/shared/constants/links';
import githubIcon from '@/shared/assets/icons/github.svg';
import linIcon from '@/shared/assets/icons/lin.svg';
import contactIcon from '@/shared/assets/icons/contact.svg';

import { API_BASE_URL } from '@/core/config/api';
import { track } from '@/core/analytics/analytics';
import { logger } from '@/core/analytics/logger';

const API_URL = `${API_BASE_URL}/api`;

const Contact = () => {
  const { t } = useI18n();
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('sending');

    try {
      const response = await fetch(`${API_URL}/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        track({ name: 'contact_form_submitted' });
        setStatus('success');
        setFormData({ name: '', email: '', message: '' });
      } else {
        track({ name: 'contact_form_failed', properties: { status_code: response.status } });
        logger.warn('contact form rejected by server', { status_code: response.status });
        setStatus('error');
      }
    } catch (error) {
      console.error('Form submission error:', error);
      track({ name: 'contact_form_failed', properties: { status_code: null } });
      logger.error('contact form request failed', {
        error_name: error instanceof Error ? error.name : 'unknown',
      });
      setStatus('error');
    }
  };

  return (
    <div className="contact">
      <div className="contact__links">
        <a
          href={LINKS.email}
          onClick={() =>
            track({ name: 'contact_link_clicked', properties: { link_type: 'email' } })
          }
          target="_blank"
          rel="noopener noreferrer"
          className="contact__link-icon"
        >
          <img src={contactIcon} alt="Email" />
        </a>
        <a
          href={LINKS.github}
          onClick={() =>
            track({ name: 'contact_link_clicked', properties: { link_type: 'github' } })
          }
          target="_blank"
          rel="noopener noreferrer"
          className="contact__link-icon"
        >
          <img src={githubIcon} alt="GitHub" />
        </a>
        <a
          href={LINKS.linkedin}
          onClick={() =>
            track({ name: 'contact_link_clicked', properties: { link_type: 'linkedin' } })
          }
          target="_blank"
          rel="noopener noreferrer"
          className="contact__link-icon"
        >
          <img src={linIcon} alt="LinkedIn" />
        </a>
      </div>
      <div className="contact__header">
        <h1 className="contact__title">{t.contact.title}</h1>
        <p className="contact__subtitle">{t.contact.subtitle}</p>
      </div>
      <form className="contact__form" onSubmit={handleSubmit}>
        <div className="contact__row">
          <div className="contact__field">
            <label htmlFor="name">{t.contact.name}</label>
            <input
              type="text"
              id="name"
              placeholder={t.contact.namePlaceholder}
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>
          <div className="contact__field">
            <label htmlFor="email">{t.contact.email}</label>
            <input
              type="email"
              id="email"
              placeholder={t.contact.emailPlaceholder}
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            />
          </div>
        </div>
        <div className="contact__field">
          <label htmlFor="message">{t.contact.message}</label>
          <textarea
            id="message"
            placeholder={t.contact.messagePlaceholder}
            required
            value={formData.message}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
          ></textarea>
        </div>
        <button type="submit" className="contact__submit" disabled={status === 'sending'}>
          {status === 'sending' ? t.contact.sending : t.contact.send}
        </button>
        {status === 'success' && <p className="contact__success">{t.contact.success}</p>}
        {status === 'error' && <p className="contact__error">{t.contact.error}</p>}
      </form>
    </div>
  );
};

export default Contact;
