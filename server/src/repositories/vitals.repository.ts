import { getDb } from '../db';
import type { VitalsBeacon } from '../validation/vitals.schema';

type Metric = VitalsBeacon['metrics'][number];

export interface VitalMeasurement {
  id: string;
  path: string;
  device: 'mobile' | 'desktop';
  name: Metric['name'];
  value: number;
  rating: Metric['rating'];
  navigationType: string;
}

export interface VitalsRepository {
  saveMeasurements(measurements: VitalMeasurement[]): Promise<void>;
}

const COLUMNS_PER_ROW = 7;

const rowPlaceholders = (row: number) =>
  `(${Array.from({ length: COLUMNS_PER_ROW }, (_, i) => `$${row * COLUMNS_PER_ROW + i + 1}`).join(', ')})`;

export class PostgresVitalsRepository implements VitalsRepository {
  async saveMeasurements(measurements: VitalMeasurement[]): Promise<void> {
    const db = await getDb();

    await db.run(
      `INSERT INTO web_vitals (metric_id, path, device, metric, value, rating, navigation_type)
       VALUES ${measurements.map((_, row) => rowPlaceholders(row)).join(', ')}
       ON CONFLICT (metric_id) DO UPDATE SET
         value = EXCLUDED.value,
         rating = EXCLUDED.rating`,
      measurements.flatMap((m) => [
        m.id,
        m.path,
        m.device,
        m.name,
        m.value,
        m.rating,
        m.navigationType,
      ])
    );
  }
}

export const vitalsRepository = new PostgresVitalsRepository();
