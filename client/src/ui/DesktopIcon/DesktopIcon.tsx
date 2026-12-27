import { useOpenApp } from '@/core/os/useOpenApp';
import { isRoutedWindowId } from '@/core/routing/windowRoutes';
import type { DesktopIconProps } from '@/shared/types/desktop-icon';
import { AppLink } from '@/ui/AppLink/AppLink';

export const DesktopIcon = ({ id, title, icon }: DesktopIconProps) => {
  const openApp = useOpenApp();
  const face = (
    <>
      <span className="desktop-icon__tile">
        <img src={icon} alt="" width={33} height={34} />
      </span>
      <span className="desktop-icon__label">{title}</span>
    </>
  );

  return isRoutedWindowId(id) ? (
    <AppLink id={id} className="desktop-icon">
      {face}
    </AppLink>
  ) : (
    <button type="button" className="desktop-icon" onClick={() => openApp(id)}>
      {face}
    </button>
  );
};
