import foldIcon from '@/shared/assets/desktop/file-fold.svg';
import pageIcon from '@/shared/assets/desktop/file-page.svg';

type DesktopFileProps = {
  href: string;
  name: string;
  kind: 'mp4' | 'pdf';
  glyph: string;
  download?: string;
};

export const DesktopFile = ({ href, name, kind, glyph, download }: DesktopFileProps) => (
  <a className="desktop-file" href={href} download={download}>
    <span className="desktop-file__icon">
      <img src={pageIcon} alt="" className="desktop-file__page" />
      <img src={foldIcon} alt="" className="desktop-file__fold" />
      <img src={glyph} alt="" className={`desktop-file__glyph desktop-file__glyph--${kind}`} />
      <span className={`desktop-file__badge desktop-file__badge--${kind}`} aria-hidden="true">
        {kind.toUpperCase()}
      </span>
    </span>
    <span className="desktop-file__name">{name}</span>
  </a>
);
