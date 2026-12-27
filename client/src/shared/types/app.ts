import type { ReactNode } from 'react';
import type { Messages } from '@/i18n/messages/en';

export type AppWindowId = keyof Messages['windowTitles'];

export type AppConfig = {
  id: AppWindowId;
  icon: string;
  path: string;
  content: ReactNode;
};
