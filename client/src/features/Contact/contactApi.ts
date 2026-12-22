import { track } from '@/core/analytics/analytics';
import { logger } from '@/core/analytics/logger';
import { API_BASE_URL } from '@/core/config/api';

export type ContactForm = { name: string; email: string; subject: string; message: string };

const requestBody = ({ subject, ...form }: ContactForm) =>
  JSON.stringify(subject.trim() ? { ...form, subject } : form);

export const sendContactForm = async (form: ContactForm): Promise<boolean> => {
  try {
    const response = await fetch(`${API_BASE_URL}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: requestBody(form),
    });
    if (response.ok) {
      track({ name: 'contact_form_submitted' });
      return true;
    }
    track({ name: 'contact_form_failed', properties: { status_code: response.status } });
    logger.warn('contact form rejected by server', { status_code: response.status });
    return false;
  } catch (error) {
    track({ name: 'contact_form_failed', properties: { status_code: null } });
    logger.error('contact form request failed', {
      error_name: error instanceof Error ? error.name : 'unknown',
    });
    return false;
  }
};
