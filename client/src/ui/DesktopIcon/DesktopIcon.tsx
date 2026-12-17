import type { MouseEvent } from 'react';
import { track } from '@/core/analytics/analytics';
import { useOS } from '@/core/os/OSContext';
import { useI18n } from '@/i18n/I18nContext';
import { en } from '@/i18n/messages/en';
import { isRoutedWindowId, pathForWindow } from '@/core/routing/windowRoutes';
import './DesktopIcon.css';
import type { DesktopIconProps } from '@/shared/types/desktop-icon';

const isPlainLeftClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

export const DesktopIcon = ({ id, title, icon }: DesktopIconProps) => {
  const { openWindow } = useOS();
  const { locale } = useI18n();

  const open = () => {
    track({
      name: 'window_opened',
      properties: { window_id: id, window_title: en.windowTitles[id] },
    });
    openWindow(id, title);
  };

  const face = (
    <>
      <div className="desktop-icon__container">
        <img src={icon} alt="" className="desktop-icon__img" />
      </div>
      <span className="desktop-icon__label">{title}</span>
    </>
  );

  if (!isRoutedWindowId(id)) {
    return (
      <button type="button" onClick={open} className="desktop-icon">
        {face}
      </button>
    );
  }

  return (
    <a
      href={pathForWindow(id, locale)}
      onClick={(event) => {
        if (isPlainLeftClick(event)) {
          event.preventDefault();
          open();
        }
      }}
      className="desktop-icon"
    >
      {face}
    </a>
  );
};
