export const APPLICATION_STATUSES = [
  'Applied',
  'In contact',
  'Interview',
  'Offer',
  'Rejected',
  'No response',
  'Closed',
] as const;

export const APPLICATION_SOURCES = [
  'Company site',
  'Job board',
  'Agency',
  'LinkedIn',
  'Direct email',
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export type ApplicationSource = (typeof APPLICATION_SOURCES)[number];

export const FIELD_LIMITS = { company: 120, role: 200, nextStep: 500, notes: 2000 } as const;

export const STALE_AFTER_DAYS = 21;
