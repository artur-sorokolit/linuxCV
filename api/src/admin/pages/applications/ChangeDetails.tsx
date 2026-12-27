import type { ApplicationChange } from '../../../ports/applicationRepository';
import { describeChange } from './describeChange';

export const ChangeDetails = ({ change }: { change: ApplicationChange }) => {
  if (change.before === null) {
    return <>Added to the table</>;
  }
  if (change.after.archivedAt !== undefined) {
    return <>{change.after.archivedAt ? 'Moved to the archive' : 'Restored from the archive'}</>;
  }
  return (
    <ul class="change">
      {describeChange(change).map(({ label, before, after }) => (
        <li>
          <span class="muted">{label}:</span> <del>{before}</del> <ins>{after}</ins>
        </li>
      ))}
    </ul>
  );
};
