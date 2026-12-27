import type { ApplicationStatus } from '../../../applications/applicationOptions';
import { statusClass } from '../../../applications/statusClass';

export const StatusTag = ({ status }: { status: ApplicationStatus }) => (
  <span class={`pill ${statusClass(status)}`}>{status}</span>
);
