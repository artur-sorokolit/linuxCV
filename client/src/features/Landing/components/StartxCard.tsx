import { desktopPath } from '@/core/routing/windowRoutes';
import { useI18n } from '@/i18n/I18nContext';
import { replayStartx } from '../hooks/startxReplay';
import './StartxCard.css';

export const StartxCard = () => {
  const { locale, content } = useI18n();
  const { startx } = content.landing;
  return (
    <a className="startx-card" href={desktopPath(locale)} onClick={replayStartx}>
      <span className="startx-card__command">{startx.command}</span>
      <span className="startx-card__text">{startx.text}</span>
      <span className="startx-card__press">
        {startx.press}
        <span className="startx-card__cursor" aria-hidden="true" />
      </span>
    </a>
  );
};
