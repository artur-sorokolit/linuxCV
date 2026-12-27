import { ApplicationsTable } from './applicationsTable';
import { requireElement } from './dom';

const STALE_AFTER_MS = 60_000;

const table = await ApplicationsTable.mount(requireElement('#applications-grid', HTMLElement));
await table.refresh();

let hiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    hiddenAt = Date.now();
  } else if (Date.now() - hiddenAt > STALE_AFTER_MS) {
    void table.refresh();
  }
});
