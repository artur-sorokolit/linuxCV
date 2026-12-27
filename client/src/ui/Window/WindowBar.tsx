import type { PointerEvent } from 'react';
import { recordings } from '@/config/recordings';
import { useOS } from '@/core/os/OSContext';
import { useI18n } from '@/i18n/I18nContext';
import type { AppWindowId } from '@/shared/types/app';
import { useWindowHeading } from './useWindowHeading';
import { VoicePill } from './VoicePill';

type WindowBarProps = {
  id: AppWindowId;
  onDragStart: (event: PointerEvent) => void;
};

export const WindowBar = ({ id, onDragStart }: WindowBarProps) => {
  const { t } = useI18n();
  const { windows, initialWindowId, minimizeWindow, toggleMaximize, closeWindow } = useOS();
  const { path, title } = useWindowHeading(id);
  const isMaximized = windows[id].isMaximized;
  const recording = windows[id].view ? undefined : recordings.voice[id];
  const Title = id === initialWindowId ? 'h1' : 'p';
  const controls = [
    { label: t.window.minimize, sign: '–', act: minimizeWindow },
    { label: isMaximized ? t.window.restore : t.window.maximize, sign: '□', act: toggleMaximize },
    { label: t.window.close, sign: '×', act: closeWindow },
  ];

  return (
    <div
      className="window-bar"
      onPointerDown={(event) => {
        if (!isMaximized) {
          onDragStart(event);
        }
      }}
      onDoubleClick={() => toggleMaximize(id)}
    >
      <span className="window-bar__path">{path}</span>
      <Title className="window-bar__title">{title}</Title>
      <div
        className="window-bar__right"
        onPointerDown={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
      >
        {recording && <VoicePill recording={recording} />}
        <div className="window-bar__controls">
          {controls.map(({ label, sign, act }) => (
            <button
              key={sign}
              type="button"
              className="window-bar__control"
              aria-label={label}
              title={label}
              onClick={() => act(id)}
            >
              <span aria-hidden="true">{sign}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
