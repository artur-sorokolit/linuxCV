import type { MouseEvent, ReactNode } from 'react';
import { useOpenApp } from '@/core/os/useOpenApp';
import { pathForWindow, type RoutedWindowId } from '@/core/routing/windowRoutes';
import { useI18n } from '@/i18n/I18nContext';

type AppLinkProps = {
  id: RoutedWindowId;
  view?: string;
  className: string;
  children: ReactNode;
};

const isPlainLeftClick = (event: MouseEvent) =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

export const AppLink = ({ id, view, className, children }: AppLinkProps) => {
  const openApp = useOpenApp();
  const { locale } = useI18n();

  return (
    <a
      href={pathForWindow(id, locale)}
      className={className}
      onClick={(event) => {
        if (isPlainLeftClick(event)) {
          event.preventDefault();
          openApp(id, view);
        }
      }}
    >
      {children}
    </a>
  );
};
