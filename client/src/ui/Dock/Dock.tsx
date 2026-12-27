import { appConfigs } from '@/config/appConfig';
import { useOS } from '@/core/os/OSContext';
import { useOpenApp } from '@/core/os/useOpenApp';
import { useI18n } from '@/i18n/I18nContext';
import type { AppWindowId } from '@/shared/types/app';
import { dockAction, dockStatus, type DockAction } from './dockItem';
import './Dock.css';

export const Dock = () => {
  const { windows, focusWindow, minimizeWindow } = useOS();
  const { t } = useI18n();
  const openApp = useOpenApp();
  const actions: Record<DockAction, (id: AppWindowId) => void> = {
    open: openApp,
    focus: focusWindow,
    minimize: minimizeWindow,
  };

  return (
    <nav className="dock" aria-label={t.desktop.dock}>
      {appConfigs.map(({ id, icon }) => {
        const status = dockStatus(windows, id);
        const title = t.windowTitles[id];
        return (
          <button
            key={id}
            type="button"
            className={`dock__item dock__item--${status}`}
            aria-label={title}
            aria-pressed={status === 'focused'}
            title={title}
            onClick={() => actions[dockAction(status)](id)}
          >
            <span className="dock__tile">
              <img src={icon} alt="" width={35} height={36} />
            </span>
          </button>
        );
      })}
    </nav>
  );
};
