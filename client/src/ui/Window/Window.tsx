import { useLayoutEffect, useRef, type PointerEvent, type ReactNode } from 'react';
import { AnimatePresence, m, useDragControls, useMotionValue } from 'framer-motion';
import { useOS } from '@/core/os/OSContext';
import type { AppWindowId } from '@/shared/types/app';
import { ChatResizeHandle } from './ChatResizeHandle';
import { MobileWindowBar } from './MobileWindowBar';
import { useChatWidth } from './useChatWidth';
import { useWindowHeading } from './useWindowHeading';
import { WindowBar } from './WindowBar';
import './Window.css';

type WindowProps = {
  id: AppWindowId;
  children: ReactNode;
};

const shown = { scale: 1, opacity: 1 } as const;
const gone = { scale: 0.92, opacity: 0 } as const;
const transition = { duration: 0.2, ease: [0.25, 0.1, 0.25, 1] } as const;
const swipeToHidePx = 120;

export const Window = ({ id, children }: WindowProps) => {
  const { windows, isMobile, focusWindow, minimizeWindow } = useOS();
  const { title } = useWindowHeading(id);
  const chatWidth = useChatWidth();
  const isChat = id === 'chat';
  const layerRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const offsetBeforeMaximize = useRef({ x: 0, y: 0 });
  const windowState = windows[id];
  const isOpen = Boolean(windowState?.isOpen);
  const isMinimized = Boolean(windowState?.isMinimized);
  const isMaximized = Boolean(windowState?.isMaximized) && !isMobile;

  useLayoutEffect(() => {
    if (isMaximized) {
      offsetBeforeMaximize.current = { x: x.get(), y: y.get() };
      x.set(0);
      y.set(0);
      return;
    }
    x.set(offsetBeforeMaximize.current.x);
    y.set(offsetBeforeMaximize.current.y);
  }, [isMaximized, x, y]);

  const startDrag = (event: PointerEvent) => dragControls.start(event);

  return (
    <div
      ref={layerRef}
      className={`window-layer${isMobile ? ' window-layer--mobile' : ''}`}
      style={{ zIndex: windowState?.zIndex }}
    >
      <AnimatePresence initial={false}>
        {isOpen && !isMobile && (
          <m.section
            key="floating"
            role="dialog"
            aria-label={title}
            inert={isMinimized}
            className={`window window--${id}${isMaximized ? ' window--maximized' : ''}`}
            style={{ x, y, ...(isChat && { '--window-width': `${chatWidth.width}px` }) }}
            drag
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={layerRef}
            dragElastic={0}
            dragMomentum={false}
            onPointerDown={() => focusWindow(id)}
            initial={gone}
            animate={isMinimized ? gone : shown}
            exit={gone}
            transition={transition}
          >
            <WindowBar id={id} onDragStart={startDrag} />
            <div className="window__content custom-scrollbar">{children}</div>
            {isChat && !isMaximized && (
              <ChatResizeHandle width={chatWidth.width} onResize={chatWidth.resize} />
            )}
          </m.section>
        )}
        {isOpen && isMobile && !isMinimized && (
          <m.section
            key="fullscreen"
            role="dialog"
            aria-label={title}
            className={`window window--mobile window--${id}`}
            drag="y"
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.8 }}
            dragMomentum={false}
            onDragEnd={(_, info) => {
              if (info.offset.y > swipeToHidePx) {
                minimizeWindow(id);
              }
            }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={transition}
          >
            <MobileWindowBar id={id} onDragStart={startDrag} />
            <div className="window__content custom-scrollbar">{children}</div>
          </m.section>
        )}
      </AnimatePresence>
    </div>
  );
};
