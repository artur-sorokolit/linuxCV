import { describe, expect, it } from 'vitest';
import { request, SITE_ORIGIN } from './request';

describe('the API worker', () => {
  it('reports ok on /health when the database answers', async () => {
    const response = await request('/health');

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: 'ok' });
  });

  it('answers an unknown path with the error envelope', async () => {
    const response = await request('/api/does-not-exist');

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      success: false,
      error: { message: 'Not Found', code: 'NOT_FOUND' },
    });
  });

  it('allows the site origin and the visitor header in a CORS preflight', async () => {
    const response = await request('/api/vitals', {
      method: 'OPTIONS',
      headers: {
        origin: SITE_ORIGIN,
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type,x-visitor-id',
      },
    });

    expect(response.status).toBe(204);
    expect(response.headers.get('access-control-allow-origin')).toBe(SITE_ORIGIN);
    expect(response.headers.get('access-control-allow-headers')?.toLowerCase()).toContain(
      'x-visitor-id'
    );
  });

  it('lets the browser reuse a CORS preflight for two hours', async () => {
    const response = await request('/api/chat/stream', {
      method: 'OPTIONS',
      headers: {
        origin: SITE_ORIGIN,
        'access-control-request-method': 'POST',
        'access-control-request-headers': 'content-type,x-visitor-id',
      },
    });

    expect(response.headers.get('access-control-max-age')).toBe('7200');
  });

  it('gives no CORS permission to another origin', async () => {
    const response = await request('/health', { headers: { origin: 'https://evil.example' } });

    expect(response.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('forbids content sniffing', async () => {
    const response = await request('/health');

    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('lets responses load nothing and be embedded nowhere', async () => {
    const response = await request('/health');

    expect(response.headers.get('content-security-policy')).toBe(
      "default-src 'none'; frame-ancestors 'none'"
    );
  });

  it('rejects a body over 32 KB with the error envelope', async () => {
    const response = await request('/api/vitals', { text: 'x'.repeat(33 * 1024) });

    expect(response.status).toBe(413);
    expect(await response.json()).toMatchObject({
      success: false,
      error: { code: 'PAYLOAD_TOO_LARGE' },
    });
  });
});
