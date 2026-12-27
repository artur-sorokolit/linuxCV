import { useCallback } from 'react';
import { track } from '@/core/analytics/analytics';
import { en } from '@/i18n/messages/en';
import type { AppWindowId } from '@/shared/types/app';
import { useOS } from './OSContext';

export const useOpenApp = () => {
  const { openWindow } = useOS();

  return useCallback(
    (id: AppWindowId, view?: string) => {
      track({
        name: 'window_opened',
        properties: { window_id: id, window_title: en.windowTitles[id] },
      });
      openWindow(id, view);
    },
    [openWindow]
  );
};
