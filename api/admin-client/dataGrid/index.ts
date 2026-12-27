import type { CreateDataGrid } from './dataGrid';
import { createTabulatorGrid } from './tabulatorGrid';

export type * from './dataGrid';

export const createDataGrid: CreateDataGrid = createTabulatorGrid;
