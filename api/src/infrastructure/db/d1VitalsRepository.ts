import type { VitalMeasurement, VitalsRepository } from '../../ports/vitalsRepository';
import type { Database } from './createDb';
import { webVitals } from './schema';
import { incoming } from './sqlUpsert';

export class D1VitalsRepository implements VitalsRepository {
  constructor(private readonly db: Database) {}

  async saveMeasurements(measurements: VitalMeasurement[]): Promise<void> {
    await this.db
      .insert(webVitals)
      .values(
        measurements.map((m) => ({
          metricId: m.id,
          path: m.path,
          device: m.device,
          metric: m.name,
          value: m.value,
          rating: m.rating,
          navigationType: m.navigationType,
        }))
      )
      .onConflictDoUpdate({
        target: webVitals.metricId,
        set: { value: incoming(webVitals.value), rating: incoming(webVitals.rating) },
      });
  }
}
