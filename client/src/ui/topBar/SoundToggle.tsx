import { useMuted } from '@/core/sound/soundPreference';
import { useI18n } from '@/i18n/I18nContext';
import volumeIcon from '@/shared/assets/desktop/volume.svg';
import volumeOffIcon from '@/shared/assets/desktop/volume-off.svg';

export const SoundToggle = () => {
  const { t } = useI18n();
  const { muted, toggleMuted } = useMuted();
  const label = muted ? t.topBar.unmute : t.topBar.mute;

  return (
    <button
      type="button"
      className="topbar__sound"
      aria-label={label}
      title={label}
      onClick={toggleMuted}
    >
      <img src={muted ? volumeOffIcon : volumeIcon} alt="" width={16} height={16} />
    </button>
  );
};
