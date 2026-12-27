import { appConfigs } from '@/config/appConfig';
import { useOS } from '@/core/os/OSContext';
import { terminalId } from '@/core/os/windowsState';
import { useI18n } from '@/i18n/I18nContext';
import { DesktopIcon } from './DesktopIcon';
import './DesktopIcon.css';

export const DesktopIcons = () => {
  const { isMobile } = useOS();
  const { t } = useI18n();
  const folders = appConfigs.filter(({ id }) => id !== terminalId);
  const terminal = appConfigs.filter(({ id }) => id === terminalId);

  return (
    <div className="desktop-icons">
      {(isMobile ? [...terminal, ...folders] : folders).map(({ id, icon }) => (
        <DesktopIcon key={id} id={id} title={t.windowTitles[id]} icon={icon} />
      ))}
    </div>
  );
};
