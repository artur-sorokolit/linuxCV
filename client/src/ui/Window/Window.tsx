import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { m, AnimatePresence, useMotionValue } from 'framer-motion';
import { useOS } from '@/core/os/OSContext';
import { WindowInfoContext } from '@/core/window/WindowInfoContext';
import type { WindowProps } from '@/shared/types/window';
import { useViewport } from '@/core/viewport';
import { topBarHeight } from '@/ui/topBar/topBarHeight';
import { centeredDragBounds, type Size } from './dragBounds';
import './Window.css';
import { useI18n } from '@/i18n/I18nContext';

export const Window: React.FC<WindowProps> = ({ id, children }) => {
  const { t } = useI18n();
  const {
    windows,
    initialWindowId,
    closeWindow,
    focusWindow,
    toggleMinimize,
    toggleMaximize,
    isMobile,
  } = useOS();
  const viewport = useViewport();
  const [windowSize, setWindowSize] = useState<Size>({ width: 0, height: 0 });
  const resizeObserver = useRef<ResizeObserver | null>(null);
  const measureWindow = useCallback((element: HTMLDivElement | null) => {
    resizeObserver.current?.disconnect();
    if (!element) {
      return;
    }
    resizeObserver.current = new ResizeObserver(() =>
      setWindowSize({ width: element.offsetWidth, height: element.offsetHeight })
    );
    resizeObserver.current.observe(element);
  }, []);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const offsetBeforeMaximize = useRef({ x: 0, y: 0 });
  const isMaximizedState = Boolean(windows[id]?.isMaximized) && !isMobile;

  useLayoutEffect(() => {
    if (isMaximizedState) {
      offsetBeforeMaximize.current = { x: x.get(), y: y.get() };
      x.set(0);
      y.set(0);
      return;
    }
    x.set(offsetBeforeMaximize.current.x);
    y.set(offsetBeforeMaximize.current.y);
  }, [isMaximizedState, x, y]);

  const windowState = windows[id];
  if (!windowState) {
    return null;
  }
  const isVisible = windowState.isOpen && !windowState.isMinimized;
  const taskbarHeight = 40;
  const isMaximized = windowState.isMaximized && !isMobile;
  const isFloating = !isMaximized && !isMobile;

  return (
    <div
      className={`window-layer${isMobile ? ' window-layer--mobile' : ''}`}
      style={{ zIndex: isMobile ? 2000 : windowState.zIndex }}
    >
      <AnimatePresence initial={id !== initialWindowId}>
        {isVisible && (
          <m.div
            key={id}
            ref={measureWindow}
            drag={isMobile ? 'y' : !isMaximized}
            dragMomentum={false}
            dragElastic={isMobile ? { top: 0, bottom: 0.8 } : 0.5}
            dragSnapToOrigin={isMobile}
            dragConstraints={
              isMobile
                ? { top: 0, bottom: viewport.height }
                : centeredDragBounds(
                    {
                      width: viewport.width,
                      height: viewport.height - topBarHeight - taskbarHeight,
                    },
                    windowSize
                  )
            }
            onDragEnd={(_, info) => {
              if (isMobile && info.offset.y > 120) {
                toggleMinimize(id);
              }
            }}
            onMouseDown={() => focusWindow(id)}
            initial={isMobile ? { y: '100%' } : { scale: 0.92, opacity: 0 }}
            animate={isMobile ? { y: 0 } : { scale: 1, opacity: 1 }}
            exit={isMobile ? { y: '100%' } : { scale: 0.92, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.25, 0.1, 0.25, 1] }}
            style={{
              x: isMobile ? undefined : x,
              y: isMobile ? undefined : y,
              position: isFloating ? 'relative' : 'fixed',
              left: isFloating ? undefined : 0,
              top: isFloating ? undefined : isMaximized ? topBarHeight : 0,
              width: isFloating ? 'auto' : '100vw',
              height: isMaximized
                ? `calc(100vh - ${topBarHeight}px - ${taskbarHeight}px)`
                : isMobile
                  ? '100vh'
                  : 'auto',
              maxWidth: '100vw',
              maxHeight: isFloating ? '100%' : '100vh',
              display: 'flex',
              flexDirection: 'column',
              transform: isMaximized ? 'none !important' : undefined,
            }}
            className={`liquid-glass window--${id} ${isMobile ? 'window--mobile' : 'rounded-lg'} ${isMaximized ? 'window--maximized' : ''}`}
          >
            {/* Window Header */}
            <div className="window-header">
              {isMobile ? (
                <div className="mobile-window-header">
                  <div></div>
                  <div className="mobile-window-header__drag-handle"></div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      closeWindow(id);
                    }}
                    className="mobile-window-control mobile-window-control--close"
                    aria-label={t.window.close}
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                  </button>
                </div>
              ) : (
                <div className="window-controls">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleMinimize(id);
                    }}
                    className="window-control window-control--minimize"
                    title={t.window.minimize}
                  ></button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleMaximize(id);
                    }}
                    className={`window-control ${isMaximized ? 'window-control--restore' : 'window-control--maximize'}`}
                    title={isMaximized ? t.window.restore : t.window.maximize}
                  ></button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      closeWindow(id);
                    }}
                    className="window-control window-control--close"
                    title={t.window.close}
                  ></button>
                </div>
              )}
            </div>

            {/* Window Content */}
            <div className="window-content custom-scrollbar">
              <WindowInfoContext.Provider value={{ isMaximized, windowId: id }}>
                {children}
              </WindowInfoContext.Provider>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
};
