import { useRef, useState } from 'react';
import type { Recording } from '@/config/recordings';
import { useI18n } from '@/i18n/I18nContext';
import playIcon from '@/shared/assets/desktop/play.svg';

type VoicePillProps = { recording: Recording };

export const VoicePill = ({ recording }: VoicePillProps) => {
  const { t } = useI18n();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setPlaying] = useState(false);

  const toggle = () => {
    if (isPlaying) {
      audioRef.current?.pause();
    } else {
      void audioRef.current?.play();
    }
  };

  return (
    <button
      type="button"
      className="window-bar__voice"
      aria-label={isPlaying ? t.window.pauseVoice : t.window.playVoice}
      aria-pressed={isPlaying}
      onClick={toggle}
    >
      <img src={playIcon} alt="" width={7} height={8} />
      {t.window.voice} · {recording.duration}
      <audio
        ref={audioRef}
        src={recording.src}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
    </button>
  );
};
