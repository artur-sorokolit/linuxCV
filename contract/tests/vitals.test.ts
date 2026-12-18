import { describe, expect, it } from 'vitest';
import { request } from '../src/http';
import { expectResponse } from '../src/expectResponse';
import { errorEnvelope } from '../src/schemas';

const MAX_BEACON_BYTES = 4 * 1024;

const beacon = {
  path: '/uk/about',
  viewportWidth: 390,
  metrics: [
    {
      id: 'v5-contract-lcp',
      name: 'LCP',
      value: 1820.5,
      rating: 'good',
      navigationType: 'navigate',
    },
    { id: 'v5-contract-cls', name: 'CLS', value: 0.02, rating: 'good', navigationType: 'navigate' },
  ],
};

const send = (text: string) => request('/api/vitals', { text });

describe('POST /api/vitals', () => {
  it('stores a text/plain beacon and answers 204 with no body', async () => {
    const response = await send(JSON.stringify(beacon));

    expect(response.status).toBe(204);
    expect(response.body).toBeNull();
  });

  it.each([
    ['a body that is not JSON', 'not json'],
    [
      'an unknown metric',
      JSON.stringify({ ...beacon, metrics: [{ ...beacon.metrics[0], name: 'FID' }] }),
    ],
    ['a path without a leading slash', JSON.stringify({ ...beacon, path: 'uk/about' })],
    ['an empty metrics list', JSON.stringify({ ...beacon, metrics: [] })],
  ])('rejects %s', async (_case, text) => {
    expectResponse(await send(text), 400, errorEnvelope('VALIDATION_ERROR'));
  });

  it('rejects a beacon over 4 KB', async () => {
    const response = await send(
      JSON.stringify({ ...beacon, padding: 'x'.repeat(MAX_BEACON_BYTES) })
    );

    expectResponse(response, 413, errorEnvelope());
  });
});
