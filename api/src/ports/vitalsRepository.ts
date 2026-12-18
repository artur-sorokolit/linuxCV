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
