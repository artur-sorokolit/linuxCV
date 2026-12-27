const typeMs = 40;
const holdMs = 1600;
const eraseMs = 20;

const roundOf = (question: string) => question.length * (typeMs + eraseMs) + holdMs;

const typedLetters = (length: number, elapsed: number): number => {
  const eraseStart = length * typeMs + holdMs;
  return elapsed < eraseStart
    ? Math.min(length, Math.floor(elapsed / typeMs))
    : length - Math.floor((elapsed - eraseStart) / eraseMs);
};

export const typedPlaceholder = (questions: readonly string[], elapsedMs: number): string => {
  const total = questions.reduce((sum, question) => sum + roundOf(question), 0);
  if (total === 0) {
    return '';
  }
  let remaining = elapsedMs % total;
  for (const question of questions) {
    if (remaining < roundOf(question)) {
      return question.slice(0, typedLetters(question.length, remaining));
    }
    remaining -= roundOf(question);
  }
  return '';
};
