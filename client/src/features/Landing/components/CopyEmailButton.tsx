import { useState } from 'react';
import { LINKS } from '@/shared/constants/links';
import { useI18n } from '@/i18n/I18nContext';
import { LandingButton } from './LandingButton';

const confirmationMs = 2000;

export const CopyEmailButton = () => {
  const { content } = useI18n();
  const [copied, setCopied] = useState(false);

  const copyEmail = async () => {
    await navigator.clipboard.writeText(LINKS.emailAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), confirmationMs);
  };

  return (
    <LandingButton variant="secondary" onClick={copyEmail}>
      <span aria-live="polite">
        {copied ? content.landing.contact.copied : content.landing.contact.copy}
      </span>
    </LandingButton>
  );
};
