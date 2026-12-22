import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useI18n } from '@/i18n/I18nContext';
import { clampChatWidth, defaultChatWidth, maxChatWidth, minChatWidth } from './chatWidth';

const keyboardStep = 24;
const screenMargin = 12;

type ChatResizeHandleProps = {
  width: number;
  onResize: (width: number) => void;
};

const roomFor = (handle: HTMLElement) => {
  const left = handle.parentElement?.getBoundingClientRect().left ?? 0;
  return window.innerWidth - left - screenMargin;
};

export const ChatResizeHandle = ({ width, onResize }: ChatResizeHandleProps) => {
  const { t } = useI18n();
  const [isResizing, setResizing] = useState(false);
  const origin = useRef({ pointerX: 0, width });

  const startResize = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    origin.current = {
      pointerX: event.clientX,
      width: event.currentTarget.parentElement?.offsetWidth ?? width,
    };
    setResizing(true);
  };

  const followPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (!isResizing) {
      return;
    }
    const next = origin.current.width + event.clientX - origin.current.pointerX;
    onResize(clampChatWidth(next, roomFor(event.currentTarget)));
  };

  const resizeByKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') {
      return;
    }
    event.preventDefault();
    const step = event.key === 'ArrowLeft' ? -keyboardStep : keyboardStep;
    onResize(clampChatWidth(width + step, roomFor(event.currentTarget)));
  };

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={t.window.resize}
      aria-valuenow={width}
      aria-valuemin={minChatWidth}
      aria-valuemax={maxChatWidth}
      title={t.window.resizeHint}
      className={`window-resize${isResizing ? ' window-resize--active' : ''}`}
      onPointerDown={startResize}
      onPointerMove={followPointer}
      onLostPointerCapture={() => setResizing(false)}
      onKeyDown={resizeByKey}
      onDoubleClick={() => onResize(defaultChatWidth)}
    />
  );
};
