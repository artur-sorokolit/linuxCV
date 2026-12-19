import { useEffect, useRef, useState } from 'react';
import { revealStep } from '../streamView';

interface StreamingMessageProps {
  text: string;
  done: boolean;
  onRevealed: () => void;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const StreamingMessage = ({ text, done, onRevealed }: StreamingMessageProps) => {
  const reduced = prefersReducedMotion();
  const [shown, setShown] = useState(() => (typeof window === 'undefined' ? text.length : 0));
  const shownRef = useRef(shown);
  const targetRef = useRef(text);
  const frameRef = useRef<number | null>(null);
  const notifiedRef = useRef(false);
  const visible = reduced ? text.length : Math.min(shown, text.length);

  useEffect(() => {
    targetRef.current = text;
    if (reduced || frameRef.current !== null || shownRef.current >= text.length) {
      return;
    }

    const tick = () => {
      const target = targetRef.current.length;
      const current = shownRef.current;
      if (current >= target) {
        frameRef.current = null;
        return;
      }

      const next = Math.min(target, current + revealStep(target - current));
      shownRef.current = next;
      setShown(next);
      frameRef.current = next < target ? requestAnimationFrame(tick) : null;
    };

    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };
  }, [text, reduced]);

  useEffect(() => {
    if (done && visible >= text.length && !notifiedRef.current) {
      notifiedRef.current = true;
      onRevealed();
    }
  }, [done, visible, text.length, onRevealed]);

  const showCursor = !(done && visible >= text.length);

  return (
    <div className="chat-stream">
      <span className="chat-stream__text">{text.slice(0, visible)}</span>
      {showCursor && <span className="chat-stream__cursor" aria-hidden="true" />}
    </div>
  );
};
