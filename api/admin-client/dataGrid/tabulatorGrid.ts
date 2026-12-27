import {
  EditModule,
  FilterModule,
  FormatModule,
  FrozenColumnsModule,
  InteractionModule,
  KeybindingsModule,
  ResizeColumnsModule,
  ResizeTableModule,
  SortModule,
  Tabulator,
  type CellComponent,
  type ColumnDefinition,
} from 'tabulator-tables';
import 'tabulator-tables/dist/css/tabulator.min.css';
import type {
  CellEditing,
  CreateDataGrid,
  DataGrid,
  DataGridOptions,
  FieldOf,
  GridAction,
  GridColumn,
  GridRow,
} from './dataGrid';
import './tabulatorGrid.css';

Tabulator.registerModule([
  EditModule,
  FilterModule,
  FormatModule,
  FrozenColumnsModule,
  InteractionModule,
  KeybindingsModule,
  ResizeColumnsModule,
  ResizeTableModule,
  SortModule,
]);

const editorOf = (editing: CellEditing): Partial<ColumnDefinition> => {
  switch (editing.kind) {
    case 'text':
      return { editor: 'input', editorParams: maxLengthParams(editing.maxLength) };
    case 'long':
      return {
        editor: 'textarea',
        editorParams: { ...maxLengthParams(editing.maxLength), shiftEnterSubmit: true },
      };
    case 'date':
      return { editor: 'date' };
    case 'choice':
      return {
        editor: 'list',
        editorParams: {
          values: [
            ...(editing.optional ? [{ label: 'None', value: '' }] : []),
            ...editing.choices.map((choice) => ({ label: choice, value: choice })),
          ],
        },
      };
  }
};

const maxLengthParams = (maxLength: number | undefined) =>
  maxLength === undefined ? {} : { elementAttributes: { maxlength: String(maxLength) } };

const textCell = (value: unknown): HTMLElement => {
  const element = document.createElement('div');
  element.className = 'grid-text';
  element.textContent = String(value ?? '');
  element.title = element.textContent;
  return element;
};

class TabulatorGrid<Row extends GridRow> implements DataGrid<Row> {
  private readonly known = new Map<number, Row>();
  private readonly table: Tabulator;

  constructor(
    container: HTMLElement,
    private readonly options: DataGridOptions<Row>
  ) {
    this.table = new Tabulator(container, {
      index: 'id',
      height: '100%',
      layout: 'fitDataStretch',
      placeholder: options.emptyText,
      editTriggerEvent: 'click',
      columns: [
        ...options.columns.map((column) => this.columnDefinition(column)),
        this.actionsColumn(),
      ],
    });
    this.table.on('cellEdited', (cell) => this.reportEdit(cell));
  }

  ready(): Promise<this> {
    return new Promise((resolve) => this.table.on('tableBuilt', () => resolve(this)));
  }

  load(rows: Row[]): Promise<void> {
    this.known.clear();
    rows.forEach((row) => this.known.set(row.id, row));
    return this.table.replaceData(rows.map((row) => ({ ...row })));
  }

  rows(): Row[] {
    return [...this.known.values()];
  }

  async put(row: Row): Promise<void> {
    this.known.set(row.id, row);
    await this.table.updateData([{ ...row }]);
    this.table.getRow(row.id).reformat();
  }

  filter(matches: (row: Row) => boolean): number {
    this.table.setFilter(({ id }: GridRow) => {
      const row = this.known.get(id);
      return row !== undefined && matches(row);
    });
    return this.table.getDataCount('active');
  }

  setColumnVisible(field: FieldOf<Row>, visible: boolean): void {
    if (visible) {
      this.table.showColumn(field);
    } else {
      this.table.hideColumn(field);
    }
  }

  private rowOf(cell: CellComponent): Row {
    const row = this.known.get(cell.getRow().getIndex());
    if (!row) {
      throw new Error('The grid shows a row that was never loaded');
    }
    return row;
  }

  private reportEdit(cell: CellComponent): void {
    const column = this.options.columns.find(({ field }) => field === cell.getField());
    if (column) {
      const value = String(cell.getValue() ?? '');
      this.options.onEdit({ before: this.rowOf(cell), field: column.field, value });
    }
  }

  private columnDefinition({
    field,
    title,
    width,
    pinned = false,
    hidden = false,
    numeric = false,
    editing,
    render,
  }: GridColumn<Row>): ColumnDefinition {
    return {
      field,
      title,
      width,
      frozen: pinned,
      visible: !hidden,
      hozAlign: numeric ? 'right' : 'left',
      headerHozAlign: numeric ? 'right' : 'left',
      sorter: numeric ? 'number' : 'string',
      sorterParams: { alignEmptyValues: 'bottom' },
      formatter: (cell) => (render ? render(this.rowOf(cell)) : textCell(cell.getValue())),
      ...(editing ? editorOf(editing) : {}),
    };
  }

  private actionsColumn(): ColumnDefinition {
    return {
      title: '',
      headerSort: false,
      formatter: (cell) => {
        const group = document.createElement('div');
        group.className = 'grid-actions';
        group.append(...this.options.actions.map((action) => this.actionButton(action, cell)));
        return group;
      },
    };
  }

  private actionButton({ label, run }: GridAction<Row>, cell: CellComponent): HTMLElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'button quiet small';
    button.textContent = label;
    button.addEventListener('click', () => run(this.rowOf(cell)));
    return button;
  }
}

export const createTabulatorGrid: CreateDataGrid = (container, options) =>
  new TabulatorGrid(container, options).ready();
