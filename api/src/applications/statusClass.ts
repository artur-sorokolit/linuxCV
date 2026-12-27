import type { ApplicationStatus } from './applicationOptions';

export const statusClass = (status: ApplicationStatus): string =>
  `status-${status.toLowerCase().replaceAll(' ', '-')}`;
