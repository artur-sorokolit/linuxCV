import type { ApplicationRow } from '../src/applications/applicationRow';
import { APPLICATION_COLUMNS } from './applicationColumns';
import { createDataGrid, type CellEdit, type DataGrid } from './dataGrid';
import { FilterForm } from './filterForm';
import { Toast } from './toast';
import { loadRows, loadSummary, saveCell, setArchived } from './trackerApi';

type RowEdit = CellEdit<ApplicationRow>;

const reasonOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);

const refreshSummary = async (): Promise<void> => {
  const current = document.querySelector('#summary');
  const wasOpen = current?.querySelector('details')?.open ?? false;
  const fresh = await loadSummary();
  fresh.querySelector('details')?.toggleAttribute('open', wasOpen);
  current?.replaceWith(fresh);
};

export class ApplicationsTable {
  private readonly toast = new Toast();

  private constructor(
    private readonly grid: DataGrid<ApplicationRow>,
    private readonly filters: FilterForm
  ) {}

  static async mount(container: HTMLElement): Promise<ApplicationsTable> {
    const grid: DataGrid<ApplicationRow> = await createDataGrid<ApplicationRow>(container, {
      columns: APPLICATION_COLUMNS,
      emptyText: 'No applications here',
      actions: [
        {
          label: 'History',
          run: ({ id }) => location.assign(`/applications/history?application=${id}`),
        },
        { label: 'Archive', run: (row) => void table.archive(row) },
      ],
      onEdit: (edit) => void table.save(edit),
    });
    const table = new ApplicationsTable(grid, new FilterForm(grid));
    return table;
  }

  async refresh(): Promise<void> {
    try {
      await this.grid.load(await loadRows());
      this.filters.apply();
      await this.recount();
    } catch (error) {
      this.toast.fail(reasonOf(error), { label: 'Retry', run: () => void this.refresh() });
    }
  }

  private async save({ before, field, value }: RowEdit): Promise<void> {
    try {
      const saved = await saveCell(before.id, field, value);
      await this.grid.put(saved);
      this.toast.show('Saved.', {
        label: 'Undo',
        run: () => void this.save({ before: saved, field, value: String(before[field] ?? '') }),
      });
      await this.recount();
    } catch (error) {
      await this.grid.put(before);
      this.toast.fail(`Not saved. ${reasonOf(error)}`, {
        label: 'Retry',
        run: () => void this.save({ before, field, value }),
      });
    }
  }

  private async archive({ id, company }: ApplicationRow): Promise<void> {
    try {
      await setArchived(id, true);
      await this.refresh();
      this.toast.show(`${company} is in the archive.`, {
        label: 'Undo',
        run: () => void this.restore(id),
      });
    } catch (error) {
      this.toast.fail(reasonOf(error));
    }
  }

  private async restore(id: number): Promise<void> {
    try {
      await setArchived(id, false);
      await this.refresh();
    } catch (error) {
      this.toast.fail(reasonOf(error));
    }
  }

  private async recount(): Promise<void> {
    this.filters.recount();
    await refreshSummary();
  }
}
