const letterDelayMs = 35;

const pauseAfterMs: Record<string, number> = {
  ',': 60,
  '.': 100,
};

export const typingDelay = (typedLetter: string): number =>
  letterDelayMs + (pauseAfterMs[typedLetter] ?? 0);

export const typingDuration = (text: string): number =>
  [...text].reduce((total, letter) => total + typingDelay(letter), 0);

export const typingOffsets = (text: string): number[] =>
  [...text].reduce<number[]>((offsets, _letter, index, letters) => {
    const previous = letters[index - 1];
    return [...offsets, previous === undefined ? 0 : offsets[index - 1] + typingDelay(previous)];
  }, []);
