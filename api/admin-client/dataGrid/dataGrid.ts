export interface GridRow {
  id: number;
}

export type FieldOf<Row> = Extract<keyof Row, string>;

export type CellEditing =
  | { kind: 'text' | 'long'; maxLength?: number }
  | { kind: 'date' }
  | { kind: 'choice'; choices: readonly string[]; optional?: boolean };

export interface GridColumn<Row> {
  field: FieldOf<Row>;
  title: string;
  width: number;
  pinned?: boolean;
  hidden?: boolean;
  numeric?: boolean;
  editing?: CellEditing;
  render?: (row: Row) => HTMLElement;
}

export interface GridAction<Row> {
  label: string;
  run: (row: Row) => void;
}

export interface CellEdit<Row> {
  before: Row;
  field: FieldOf<Row>;
  value: string;
}

export interface DataGridOptions<Row> {
  columns: GridColumn<Row>[];
  actions: GridAction<Row>[];
  emptyText: string;
  onEdit: (edit: CellEdit<Row>) => void;
}

export interface DataGrid<Row> {
  load(rows: Row[]): Promise<void>;
  rows(): Row[];
  put(row: Row): Promise<void>;
  filter(matches: (row: Row) => boolean): number;
  setColumnVisible(field: FieldOf<Row>, visible: boolean): void;
}

export type CreateDataGrid = <Row extends GridRow>(
  container: HTMLElement,
  options: DataGridOptions<Row>
) => Promise<DataGrid<Row>>;
