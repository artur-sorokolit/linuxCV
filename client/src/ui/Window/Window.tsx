import React from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { useOS } from '@/core/os/OSContext';
import { WindowInfoContext } from '@/core/window/WindowInfoContext';
import type { WindowProps } from '@/shared/types/window';
import { useViewport } from '@/core/viewport';
import './Window.css';

export const Window: React.FC<WindowProps> = ({ id, children }) => {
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

  const windowState = windows[id];
  if (!windowState) {
    return null;
  }
  const isVisible = windowState.isOpen && !windowState.isMinimized;
  const taskbarHeight = 40;
  const isMaximized = windowState.isMaximized && !isMobile;
  const initialX = isMobile ? 0 : Math.max(0, (viewport.width - 420) / 2);
  const initialY = isMobile ? 0 : Math.max(60, (viewport.height - 400) / 4);

  return (
    <AnimatePresence initial={id !== initialWindowId}>
      {isVisible && (
        <m.div
          key={id}
          drag={isMobile ? 'y' : !isMaximized}
          dragMomentum={false}
          dragElastic={isMobile ? { top: 0, bottom: 0.8 } : 0.5}
          dragSnapToOrigin={isMobile}
          dragConstraints={
            isMobile
              ? { top: 0, bottom: viewport.height }
              : {
                  left: -initialX,
                  top: 28 - initialY,
                  right: viewport.width - (isMobile ? viewport.width : 420) - initialX,
                  bottom: viewport.height - (isMobile ? viewport.height : 300) - initialY,
                }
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
            zIndex: isMobile ? 2000 : windowState.zIndex,
            position: 'fixed',
            left: isMaximized || isMobile ? 0 : 'max(0px, calc((100vw - 420px) / 2))',
            top: isMaximized ? 28 : isMobile ? 0 : 'max(60px, calc((100vh - 400px) / 4))',
            width: isMaximized ? '100vw' : isMobile ? '100vw' : 'auto',
            height: isMaximized
              ? `calc(100vh - 28px - ${taskbarHeight}px)`
              : isMobile
                ? '100vh'
                : 'auto',
            maxWidth: '100vw',
            maxHeight: '100vh',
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
                  aria-label="Close"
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
                  title="Minimize"
                ></button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleMaximize(id);
                  }}
                  className={`window-control ${isMaximized ? 'window-control--restore' : 'window-control--maximize'}`}
                  title={isMaximized ? 'Restore' : 'Maximize'}
                ></button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    closeWindow(id);
                  }}
                  className="window-control window-control--close"
                  title="Close"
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
  );
};
