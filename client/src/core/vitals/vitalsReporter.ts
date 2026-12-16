import type { Metric } from 'web-vitals';

type ReporterOptions = { path: string; viewportWidth: number; send: (body: string) => void };

type BeaconMetric = Pick<Metric, 'id' | 'name' | 'value' | 'rating' | 'navigationType'>;

const CLS_PRECISION = 10_000;

const roundValue = ({ name, value }: Metric) =>
  name === 'CLS' ? Math.round(value * CLS_PRECISION) / CLS_PRECISION : Math.round(value);

export const createVitalsReporter = ({ path, viewportWidth, send }: ReporterOptions) => {
  const pending = new Map<string, BeaconMetric>();

  return {
    add: (metric: Metric) => {
      const { id, name, rating, navigationType } = metric;
      pending.set(id, { id, name, value: roundValue(metric), rating, navigationType });
    },
    flush: () => {
      if (pending.size === 0) {
        return;
      }
      send(JSON.stringify({ path, viewportWidth, metrics: [...pending.values()] }));
      pending.clear();
    },
  };
};
