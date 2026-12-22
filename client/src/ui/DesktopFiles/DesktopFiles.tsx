import { recordings } from '@/config/recordings';
import mp4Glyph from '@/shared/assets/desktop/file-mp4.svg';
import pdfGlyph from '@/shared/assets/desktop/file-pdf.svg';
import { LINKS } from '@/shared/constants/links';
import { DesktopFile } from './DesktopFile';
import './DesktopFiles.css';

export const DesktopFiles = () => (
  <div className="desktop-files">
    {recordings.introVideo && (
      <DesktopFile href={recordings.introVideo.src} name="intro.mp4" kind="mp4" glyph={mp4Glyph} />
    )}
    <DesktopFile
      href={LINKS.cv}
      name={LINKS.cvLabel}
      kind="pdf"
      glyph={pdfGlyph}
      download={LINKS.cvFileName}
    />
  </div>
);
