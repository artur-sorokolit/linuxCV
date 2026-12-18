import { describe, it } from 'vitest';
import { env } from '../src/env';
import { randomClientIp, request } from '../src/http';
import { expectResponse } from '../src/expectResponse';
import { contactAccepted, errorEnvelope } from '../src/schemas';

const CONTACT_LIMIT_PER_HOUR = 3;

const validForm = {
  name: 'Contract Suite',
  email: 'contract@example.com',
  message: 'Checking that the contact form still works.',
};

const submit = (form: Record<string, unknown>, clientIp?: string) =>
  request('/api/contact', { json: form, clientIp });

describe('POST /api/contact', () => {
  it('accepts a valid message', async () => {
    expectResponse(await submit(validForm), 201, contactAccepted);
  });

  it.each([
    ['an invalid email', { ...validForm, email: 'not-an-email' }],
    ['an empty name', { ...validForm, name: '   ' }],
    ['a missing message', { name: validForm.name, email: validForm.email }],
    ['a message over 5000 characters', { ...validForm, message: 'x'.repeat(5001) }],
  ])('rejects %s', async (_case, form) => {
    expectResponse(await submit(form), 400, errorEnvelope('VALIDATION_ERROR'));
  });

  it.runIf(env.localTarget)(
    'allows three messages per hour from one address, then rate limits',
    async () => {
      const clientIp = randomClientIp();

      for (let attempt = 1; attempt <= CONTACT_LIMIT_PER_HOUR; attempt += 1) {
        expectResponse(await submit(validForm, clientIp), 201, contactAccepted);
      }

      expectResponse(await submit(validForm, clientIp), 429, errorEnvelope('RATE_LIMITED'));
    }
  );
});
