import { describe, it, expect, beforeEach } from 'vitest';
import { mock, type MockProxy } from 'vitest-mock-extended';
import { VitalsService } from './vitals.service';
import type { VitalsRepository } from '../repositories/vitals.repository';
import type { VitalsBeacon } from '../validation/vitals.schema';

const beacon = (viewportWidth: number): VitalsBeacon => ({
  path: '/projects',
  viewportWidth,
  metrics: [
    { id: 'v6-1-1', name: 'LCP', value: 2100, rating: 'good', navigationType: 'navigate' },
    {
      id: 'v6-1-2',
      name: 'INP',
      value: 320,
      rating: 'needs-improvement',
      navigationType: 'navigate',
    },
  ],
});

describe('VitalsService', () => {
  let repository: MockProxy<VitalsRepository>;
  let service: VitalsService;

  beforeEach(() => {
    repository = mock<VitalsRepository>();
    service = new VitalsService(repository);
  });

  it('stores one measurement per reported metric', async () => {
    await service.record(beacon(1440));

    expect(repository.saveMeasurements).toHaveBeenCalledWith([
      {
        id: 'v6-1-1',
        path: '/projects',
        device: 'desktop',
        name: 'LCP',
        value: 2100,
        rating: 'good',
        navigationType: 'navigate',
      },
      {
        id: 'v6-1-2',
        path: '/projects',
        device: 'desktop',
        name: 'INP',
        value: 320,
        rating: 'needs-improvement',
        navigationType: 'navigate',
      },
    ]);
  });

  it('files a narrow screen under mobile, where the site switches layout', async () => {
    await service.record(beacon(767));

    const [measurements] = repository.saveMeasurements.mock.calls[0];
    expect(measurements.every((m) => m.device === 'mobile')).toBe(true);
  });

  it('files the layout breakpoint itself under desktop', async () => {
    await service.record(beacon(768));

    const [measurements] = repository.saveMeasurements.mock.calls[0];
    expect(measurements.every((m) => m.device === 'desktop')).toBe(true);
  });

  it('keeps only the latest report when a beacon repeats a measurement', async () => {
    const repeated = beacon(1440);
    repeated.metrics.push({ ...repeated.metrics[0], value: 2600, rating: 'needs-improvement' });

    await service.record(repeated);

    const [measurements] = repository.saveMeasurements.mock.calls[0];
    expect(measurements.filter((m) => m.id === 'v6-1-1')).toEqual([
      expect.objectContaining({ value: 2600, rating: 'needs-improvement' }),
    ]);
  });
});
