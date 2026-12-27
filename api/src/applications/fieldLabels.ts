import type { ApplicationFields } from './application';

export const FIELD_LABELS: Record<keyof ApplicationFields, string> = {
  company: 'Company',
  role: 'Role',
  status: 'Status',
  appliedOn: 'Applied',
  lastActivityOn: 'Last activity',
  nextStep: 'Next step',
  source: 'Source',
  gmailUrl: 'Gmail',
  notes: 'Notes',
  threadIds: 'Thread IDs',
};
