import { describe, it, expect } from 'vitest';
import { vitalsBeaconSchema } from './vitals.schema';

const VALID_BEACON = {
  path: '/experience',
  viewportWidth: 390,
  metrics: [
    {
      id: 'v6-1765900000000-1',
      name: 'LCP',
      value: 1834.2,
      rating: 'good',
      navigationType: 'navigate',
    },
    {
      id: 'v6-1765900000000-2',
      name: 'CLS',
      value: 0.012,
      rating: 'good',
      navigationType: 'navigate',
    },
  ],
};

const parse = (beacon: unknown) => vitalsBeaconSchema.safeParse(JSON.stringify(beacon));

describe('web vitals beacon validation', () => {
  it('accepts a beacon sent as plain text', () => {
    const result = parse(VALID_BEACON);

    expect(result.success && result.data).toEqual(VALID_BEACON);
  });

  it('rejects a body that is not JSON', () => {
    expect(vitalsBeaconSchema.safeParse('{"path":').success).toBe(false);
  });

  it('rejects a metric the site does not collect', () => {
    const beacon = { ...VALID_BEACON, metrics: [{ ...VALID_BEACON.metrics[0], name: 'FID' }] };

    expect(parse(beacon).success).toBe(false);
  });

  it('rejects a negative measurement', () => {
    const beacon = { ...VALID_BEACON, metrics: [{ ...VALID_BEACON.metrics[0], value: -1 }] };

    expect(parse(beacon).success).toBe(false);
  });

  it('rejects a measurement longer than a visit could take', () => {
    const beacon = { ...VALID_BEACON, metrics: [{ ...VALID_BEACON.metrics[0], value: 600_001 }] };

    expect(parse(beacon).success).toBe(false);
  });

  it('rejects a path that is not a site path', () => {
    expect(parse({ ...VALID_BEACON, path: 'https://evil.example/' }).success).toBe(false);
  });

  it('rejects text the database cannot store', () => {
    expect(parse({ ...VALID_BEACON, path: '/\u0000' }).success).toBe(false);
  });

  it('rejects an oversized path', () => {
    expect(parse({ ...VALID_BEACON, path: `/${'a'.repeat(200)}` }).success).toBe(false);
  });

  it('rejects a metric without the id that ties its later updates together', () => {
    const { id: _id, ...anonymous } = VALID_BEACON.metrics[0];

    expect(parse({ ...VALID_BEACON, metrics: [anonymous] }).success).toBe(false);
  });

  it('rejects a beacon without metrics', () => {
    expect(parse({ ...VALID_BEACON, metrics: [] }).success).toBe(false);
  });

  it('rejects a beacon carrying more metrics than a page view produces', () => {
    const metrics = Array.from({ length: 11 }, () => VALID_BEACON.metrics[0]);

    expect(parse({ ...VALID_BEACON, metrics }).success).toBe(false);
  });
});
