import { appConfigs } from '@/config/appConfig';
import { useOS } from '@/core/os/OSContext';
import { terminalId } from '@/core/os/windowsState';
import { useI18n } from '@/i18n/I18nContext';
import type { Messages } from '@/i18n/messages/en';
import type { AppWindowId } from '@/shared/types/app';

export type WindowHeading = { path: string; title: string };

const terminalTitle = 'artur@dev: ~';

const titleOf = (id: AppWindowId, t: Messages): string => {
  if (id === terminalId) {
    return terminalTitle;
  }
  return id === 'contact' ? t.contact.title : t.windowTitles[id];
};

export const useWindowHeading = (id: AppWindowId): WindowHeading => {
  const { windows } = useOS();
  const { content, t } = useI18n();
  const path = appConfigs.find((app) => app.id === id)?.path ?? '';
  const project = content.desktop.projects.find((item) => item.id === windows[id]?.view);

  return project
    ? { path: `${path}/${project.slug}`, title: project.title }
    : { path, title: titleOf(id, t) };
};
