import type { Application } from '../../applications/application';
import type { AddOutcome, UpdateOutcome } from '../../applications/applicationTracker';
import { idleDays } from '../../applications/idleDays';

const withoutEmpty = (fields: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== null));

export const applicationView = (
  { createdAt: _createdAt, updatedAt, ...application }: Application,
  today: string
): Record<string, unknown> =>
  withoutEmpty({
    ...application,
    idleDays: idleDays(application.lastActivityOn, today),
    updatedAt,
  });

export const outcomeView = (
  result: AddOutcome | UpdateOutcome,
  today: string
): Record<string, unknown> =>
  result.outcome === 'not_found'
    ? { ...result }
    : { outcome: result.outcome, application: applicationView(result.application, today) };
