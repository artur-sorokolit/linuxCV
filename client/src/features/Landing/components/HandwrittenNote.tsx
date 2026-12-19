import './HandwrittenNote.css';

type HandwrittenNoteProps = {
  children: string;
  className?: string;
};

export const HandwrittenNote = ({ children, className = '' }: HandwrittenNoteProps) => (
  <p className={`handwritten-note ${className}`.trim()} aria-hidden="true">
    {children}
  </p>
);
