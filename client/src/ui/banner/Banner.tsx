import React from 'react';
import './Banner.css';
import { useI18n } from '@/i18n/I18nContext';
import { LINKS } from '@/shared/constants/links';

interface BannerProps {
  onClick?: () => void;
  link?: string;
}

export const Banner: React.FC<BannerProps> = ({ onClick, link }) => {
  const { t } = useI18n();
  const targetLink = link || LINKS.email;

  const handleButtonClick = (e: React.MouseEvent) => {
    if (onClick) {
      e.preventDefault();
      onClick();
    }
  };

  return (
    <div className="banner liquid-glass">
      <div className="banner__content">
        <p className="banner__title">
          {t.banner.title} <span className="gradient-text">{t.banner.subtitle}</span>
        </p>
        <p className="banner__text">{t.banner.text}</p>
        <a
          href={targetLink}
          className="banner__button"
          onClick={handleButtonClick}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t.banner.button}
          <div className="banner__button-glow" />
        </a>
      </div>
    </div>
  );
};

export default Banner;
