import { useMinuteClock } from '@/ui/topBar/useMinuteClock';
import { localeTags } from '@shared/data/locales';
import { useI18n } from '@/i18n/I18nContext';
import './LandingFooter.css';

export const LandingFooter = () => {
  const { locale, content } = useI18n();
  const time = useMinuteClock();
  const { footer } = content.landing;

  return (
    <footer className="landing-footer">
      <p className="landing-footer__status">
        <span className="landing-footer__online">{footer.online}</span>
        <span>{footer.branch}</span>
        <span>
          {content.profile.location}
          {time &&
            ` · ${time.toLocaleTimeString(localeTags[locale], {
              hour: '2-digit',
              minute: '2-digit',
              hour12: false,
              timeZone: 'Europe/London',
            })}`}
        </span>
        <span>{footer.rights}</span>
      </p>
      <p>
        {footer.desktopShortcut} · <a href="#top">{footer.top}</a>
      </p>
    </footer>
  );
};
