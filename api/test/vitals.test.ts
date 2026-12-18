import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import { request } from './request';

const VITALS_PER_MINUTE = 10;

const beaconWith = (metricId: string, value: number) =>
  JSON.stringify({
    path: '/uk/about',
    viewportWidth: 390,
    metrics: [{ id: metricId, name: 'LCP', value, rating: 'good', navigationType: 'navigate' }],
  });

const storedVital = (metricId: string) =>
  env.DB.prepare(
    'SELECT path, device, metric, value, rating, navigation_type, created_at FROM web_vitals WHERE metric_id = ?'
  )
    .bind(metricId)
    .first();

describe('POST /api/vitals', () => {
  it('stores a beacon and answers 204 with no body', async () => {
    const metricId = crypto.randomUUID();

    const response = await request('/api/vitals', { text: beaconWith(metricId, 1820.5) });

    expect(response.status).toBe(204);
    expect(await response.text()).toBe('');
    expect(await storedVital(metricId)).toEqual({
      path: '/uk/about',
      device: 'mobile',
      metric: 'LCP',
      value: 1820.5,
      rating: 'good',
      navigation_type: 'navigate',
      created_at: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/),
    });
  });

  it('updates a measurement the browser reports again', async () => {
    const metricId = crypto.randomUUID();

    await request('/api/vitals', { text: beaconWith(metricId, 1000) });
    await request('/api/vitals', { text: beaconWith(metricId, 2600) });

    expect(await storedVital(metricId)).toMatchObject({ value: 2600 });
  });

  it('rejects a body that is not JSON', async () => {
    const response = await request('/api/vitals', { text: 'not json' });

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
  });

  it('rejects a beacon over 4 KB', async () => {
    const response = await request('/api/vitals', { text: 'x'.repeat(5 * 1024) });

    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({ error: { code: 'PAYLOAD_TOO_LARGE' } });
  });

  it('limits one address to 10 beacons a minute', async () => {
    const clientIp = crypto.randomUUID();
    const statuses: number[] = [];

    for (let attempt = 0; attempt <= VITALS_PER_MINUTE; attempt += 1) {
      const response = await request('/api/vitals', {
        clientIp,
        text: beaconWith(crypto.randomUUID(), 100),
      });
      statuses.push(response.status);
    }

    expect(statuses.slice(0, VITALS_PER_MINUTE).every((status) => status === 204)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
  });
});
