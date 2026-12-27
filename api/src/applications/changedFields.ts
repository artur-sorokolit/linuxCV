import type { ApplicationEdit, TrackedPatch, TrackedState } from '../ports/applicationRepository';

type Entry = [string, unknown];

const isSameValue = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b);

const definedEntries = (patch: TrackedPatch): Entry[] =>
  Object.entries(patch).filter(([, value]) => value !== undefined);

export const matchesState = (state: TrackedState, expected: TrackedPatch): boolean => {
  const current: Record<string, unknown> = { ...state };
  return definedEntries(expected).every(([field, value]) => isSameValue(current[field], value));
};

export const changedFields = (
  state: TrackedState,
  patch: TrackedPatch
): Omit<ApplicationEdit, 'id'> | undefined => {
  const current: Record<string, unknown> = { ...state };
  const changed = definedEntries(patch).filter(
    ([field, value]) => !isSameValue(current[field], value)
  );
  if (changed.length === 0) {
    return undefined;
  }
  return {
    before: Object.fromEntries(changed.map(([field]) => [field, current[field]])),
    after: Object.fromEntries(changed),
  };
};
