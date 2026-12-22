import type { PointerEvent } from 'react';
import { useOS } from '@/core/os/OSContext';
import { useI18n } from '@/i18n/I18nContext';
import type { AppWindowId } from '@/shared/types/app';
import { useWindowHeading } from './useWindowHeading';

type MobileWindowBarProps = {
  id: AppWindowId;
  onDragStart: (event: PointerEvent) => void;
};

export const MobileWindowBar = ({ id, onDragStart }: MobileWindowBarProps) => {
  const { t } = useI18n();
  const { initialWindowId, closeWindow } = useOS();
  const { title } = useWindowHeading(id);
  const Title = id === initialWindowId ? 'h1' : 'p';

  return (
    <div className="window-bar window-bar--mobile" onPointerDown={onDragStart}>
      <span className="window-bar__handle" />
      <Title className="window-bar__title">{title}</Title>
      <button
        type="button"
        className="window-bar__control window-bar__control--large"
        aria-label={t.window.close}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => closeWindow(id)}
      >
        <span aria-hidden="true">×</span>
      </button>
    </div>
  );
};
