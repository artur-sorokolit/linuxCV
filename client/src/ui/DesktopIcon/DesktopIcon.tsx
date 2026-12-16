import type { MouseEvent } from 'react';
import { useOS } from '@/core/os/OSContext';
import { isRoutedWindowId, pathForWindow } from '@/core/routing/windowRoutes';
import './DesktopIcon.css';
import type { DesktopIconProps } from '@/shared/types/desktop-icon';

const isPlainLeftClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

export const DesktopIcon = ({ id, title, icon }: DesktopIconProps) => {
  const { openWindow } = useOS();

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
      <button type="button" onClick={() => openWindow(id, title)} className="desktop-icon">
        {face}
      </button>
    );
  }

  return (
    <a
      href={pathForWindow(id)}
      onClick={(event) => {
        if (isPlainLeftClick(event)) {
          event.preventDefault();
          openWindow(id, title);
        }
      }}
      className="desktop-icon"
    >
      {face}
    </a>
  );
};
