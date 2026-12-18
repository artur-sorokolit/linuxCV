import { describe, it } from 'vitest';
import { request } from '../src/http';
import { expectResponse } from '../src/expectResponse';
import { healthOk } from '../src/schemas';

describe('GET /health', () => {
  it('reports ok when the database answers', async () => {
    expectResponse(await request('/health'), 200, healthOk);
  });
});
