import { useEffect, useState } from 'react';
import { typedPlaceholder } from '../typedPlaceholder';

const frameMs = 20;

type TypedPlaceholderProps = { questions: readonly string[] };

export const TypedPlaceholder = ({ questions }: TypedPlaceholderProps) => {
  const [text, setText] = useState('');

  useEffect(() => {
    const startedAt = performance.now();
    const timer = setInterval(
      () => setText(typedPlaceholder(questions, performance.now() - startedAt)),
      frameMs
    );
    return () => clearInterval(timer);
  }, [questions]);

  return (
    <span className="terminal__typed" aria-hidden="true">
      {text}
      <span className="terminal__caret" />
    </span>
  );
};
