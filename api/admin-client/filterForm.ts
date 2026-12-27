import type { ApplicationRow } from '../src/applications/applicationRow';
import type { DataGrid } from './dataGrid';
import { requireElement } from './dom';
import { filterFromParams, matchesFilter } from './rowFilter';

const formParams = (form: HTMLFormElement): URLSearchParams =>
  new URLSearchParams(
    [...new FormData(form)].filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string' && entry[1] !== ''
    )
  );

const fillForm = (form: HTMLFormElement, params: URLSearchParams): void => {
  for (const control of form.elements) {
    if (control instanceof HTMLInputElement && control.type === 'checkbox') {
      control.checked = control.name !== '' && params.getAll(control.name).includes(control.value);
    } else if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement) {
      control.value = params.get(control.name) ?? '';
    }
  }
};

export class FilterForm {
  private readonly form = requireElement('#filters', HTMLFormElement);
  private readonly shownCount = requireElement('#shown-count', HTMLOutputElement);
  private readonly threadIds = requireElement('#show-thread-ids', HTMLInputElement);

  constructor(private readonly grid: DataGrid<ApplicationRow>) {
    fillForm(this.form, new URLSearchParams(location.search));
    this.sizeStages();
    this.form.addEventListener('submit', (event) => event.preventDefault());
    this.form.addEventListener('input', () => this.apply());
    this.form.addEventListener('reset', () => setTimeout(() => this.apply()));
  }

  apply(): void {
    const params = formParams(this.form);
    const filter = filterFromParams(params);
    const shown = this.grid.filter((row) => matchesFilter(row, filter));
    this.shownCount.value = `${shown} of ${this.grid.rows().length}`;
    this.grid.setColumnVisible('threadIds', this.threadIds.checked);
    const query = params.toString();
    history.replaceState(null, '', query ? `?${query}` : location.pathname);
  }

  recount(): void {
    const statuses = this.grid.rows().map(({ status }) => status);
    this.form.querySelectorAll<HTMLElement>('.stage').forEach((stage) => {
      const { value } = requireElement('input', HTMLInputElement, stage);
      const count = statuses.filter((status) => status === value).length;
      requireElement('.stage-count', HTMLElement, stage).textContent = String(count);
    });
    this.sizeStages();
  }

  private sizeStages(): void {
    this.form.querySelectorAll<HTMLElement>('.stage').forEach((stage) => {
      stage.style.flexGrow = requireElement('.stage-count', HTMLElement, stage).textContent;
    });
  }
}
