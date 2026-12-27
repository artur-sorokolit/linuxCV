import { useEffect } from 'react';
import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { useOpenApp } from '@/core/os/useOpenApp';
import { useI18n } from '@/i18n/I18nContext';
import mePhoto from '@/shared/assets/images/me.webp?w=96&format=webp';
import { useContactPrompt } from './useContactPrompt';
import './ContactPrompt.css';

export const ContactPrompt = () => {
  const { t } = useI18n();
  const openApp = useOpenApp();
  const { isShown, dismiss } = useContactPrompt();
  const away = useReducedMotion() ? { opacity: 0 } : { opacity: 0, y: 16 };

  useEffect(() => {
    if (!isShown) {
      return;
    }
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dismiss();
      }
    };
    document.addEventListener('keydown', dismissOnEscape);
    return () => document.removeEventListener('keydown', dismissOnEscape);
  }, [isShown, dismiss]);

  return (
    <div className="contact-prompt-area" role="status" aria-live="polite">
      <AnimatePresence>
        {isShown && (
          <m.div
            className="contact-prompt"
            initial={away}
            animate={{ opacity: 1, y: 0 }}
            exit={away}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <div className="contact-prompt__top">
              <span className="contact-prompt__sender">{t.prompt.sender}</span>
              <button
                type="button"
                className="contact-prompt__close"
                aria-label={t.prompt.close}
                onClick={dismiss}
              >
                ×
              </button>
            </div>
            <div className="contact-prompt__body">
              <img src={mePhoto} alt="" className="contact-prompt__photo" />
              <div>
                <p className="contact-prompt__title">{t.prompt.title}</p>
                <p className="contact-prompt__text">{t.prompt.text}</p>
              </div>
            </div>
            <div className="contact-prompt__actions">
              <button
                type="button"
                className="contact-prompt__button contact-prompt__button--primary"
                onClick={() => {
                  dismiss();
                  openApp('contact');
                }}
              >
                {t.prompt.send}
              </button>
              <button type="button" className="contact-prompt__button" onClick={dismiss}>
                {t.prompt.later}
              </button>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
};
