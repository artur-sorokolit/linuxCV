import { describe, expect, it } from 'vitest';
import { env } from '../src/env';
import { request } from '../src/http';
import { expectResponse } from '../src/expectResponse';
import { errorEnvelope } from '../src/schemas';

const MAX_JSON_BODY_BYTES = 32 * 1024;

describe('HTTP behaviour shared by every endpoint', () => {
  it('answers a CORS preflight from the site with the visitor header allowed', async () => {
    const response = await request('/api/chat/sessions', {
      method: 'OPTIONS',
      headers: {
        origin: env.origin,
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type,x-visitor-id',
      },
    });

    expect(response.status).toBeGreaterThanOrEqual(200);
    expect(response.status).toBeLessThan(300);
    expect(response.headers.get('access-control-allow-origin')).toBe(env.origin);
    expect(response.headers.get('access-control-allow-headers')?.toLowerCase()).toContain(
      'x-visitor-id'
    );
  });

  it('forbids content sniffing', async () => {
    const response = await request('/health');

    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('rejects a malformed JSON body with the error envelope', async () => {
    const response = await request('/api/contact', {
      text: '{"name":',
      headers: { 'content-type': 'application/json' },
    });

    expectResponse(response, 400, errorEnvelope());
  });

  it('rejects a JSON body over 32 KB', async () => {
    const response = await request('/api/contact', {
      json: {
        name: 'Contract',
        email: 'contract@example.com',
        message: 'x'.repeat(MAX_JSON_BODY_BYTES),
      },
    });

    expectResponse(response, 413, errorEnvelope());
  });

  it('answers 404 for an unknown API path', async () => {
    const response = await request('/api/does-not-exist');

    expect(response.status).toBe(404);
  });
});
