import type { CSSProperties } from 'react';
import { typingDuration, typingOffsets } from '../effects/typing';
import './TypedHeadline.css';

type TypedHeadlineProps = {
  text: string;
};

const wordsWithOffsets = (text: string) => {
  const offsets = typingOffsets(text);
  let position = 0;
  return text.split(' ').map((word) => {
    const start = position;
    position += word.length + 1;
    return { word, offsets: offsets.slice(start, start + word.length) };
  });
};

type OffsetStyle = CSSProperties & { '--typing-offset': string };

const offsetStyle = (offsetMs: number): OffsetStyle => ({ '--typing-offset': `${offsetMs}ms` });

export const TypedHeadline = ({ text }: TypedHeadlineProps) => {
  const words = wordsWithOffsets(text);
  return (
    <h1 className="typed-headline">
      {words.map(({ word, offsets }, wordIndex) => (
        <span key={`${word}-${wordIndex}`}>
          <span className="typed-headline__word">
            {[...word].map((letter, letterIndex) => (
              <span
                key={letterIndex}
                className="typed-headline__letter"
                style={offsetStyle(offsets[letterIndex])}
              >
                {letter}
              </span>
            ))}
            {wordIndex === words.length - 1 && (
              <span
                className="typed-headline__caret"
                aria-hidden="true"
                style={offsetStyle(typingDuration(text))}
              />
            )}
          </span>{' '}
        </span>
      ))}
    </h1>
  );
};
