import { describe, expect, it } from 'vitest';
import { accessToken, adminRequest } from './adminRequest';

describe('admin access', () => {
  it('opens the panel for the owner signed in through Cloudflare Access', async () => {
    const response = await adminRequest('/settings');

    expect(response.status).toBe(200);
  });

  it.each([
    ['no Access token at all', async () => null],
    ['someone else signed in', () => accessToken({ email: 'stranger@example.com' })],
    ['a token for another Access app', () => accessToken({ aud: ['other-app'] })],
    ['a token from another Access team', () => accessToken({ iss: 'https://evil.example' })],
    ['an expired token', () => accessToken({ exp: Math.floor(Date.now() / 1000) - 60 })],
    ['a token that is not a JWT', async () => 'not-a-token'],
  ])('refuses %s', async (_case, tokenFor) => {
    const response = await adminRequest('/settings', { token: await tokenFor() });

    expect(response.status).toBe(403);
    expect(await response.text()).not.toContain('chatDailyLimit');
  });

  it('refuses a form posted from another site even with a valid token', async () => {
    const response = await adminRequest('/settings', {
      form: { chatDailyLimit: '1' },
      headers: { origin: 'https://evil.example', 'sec-fetch-site': 'cross-site' },
    });

    expect(response.status).toBe(403);
  });

  it('tells search engines and frames to stay away', async () => {
    const response = await adminRequest('/settings');

    expect(response.headers.get('x-robots-tag')).toBe('noindex, nofollow');
    expect(response.headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
  });
});
