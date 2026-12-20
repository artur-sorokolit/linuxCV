import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { createDb } from '../../src/infrastructure/db/createDb';
import { D1SettingsStore } from '../../src/infrastructure/db/d1SettingsStore';
import { DEFAULT_SETTINGS } from '../../src/settings/siteSettings';
import { adminRequest } from './adminRequest';
import { clearAdminData } from './seed';

const stored = () => new D1SettingsStore(createDb(env)).load();

const validForm = {
  chatEnabled: 'on',
  chatBurstLimit: '10',
  chatDailyLimit: '50',
  chatRetentionDays: '90',
};

describe('admin settings', () => {
  beforeEach(async () => {
    await clearAdminData();
  });

  it('shows the current values in the form', async () => {
    const page = await (await adminRequest('/settings')).text();

    expect(page).toContain('name="chatDailyLimit"');
    expect(page).toContain(`value="${DEFAULT_SETTINGS.chatDailyLimit}"`);
    expect(page).toMatch(/name="chatEnabled"[^>]*checked/);
  });

  it('saves the new values and returns to the form', async () => {
    const response = await adminRequest('/settings', { form: validForm });

    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('/settings?saved=1');
    expect(await stored()).toEqual({
      chatEnabled: true,
      chatBurstLimit: 10,
      chatDailyLimit: 50,
      chatRetentionDays: 90,
    });
  });

  it('switches the chat off when the box is left unticked', async () => {
    const { chatEnabled: _ticked, ...unticked } = validForm;

    await adminRequest('/settings', { form: unticked });

    expect((await stored()).chatEnabled).toBe(false);
  });

  it('keeps the old values and explains the problem when a value is invalid', async () => {
    const response = await adminRequest('/settings', {
      form: { ...validForm, chatDailyLimit: '0' },
    });

    expect(response.status).toBe(400);
    expect(await response.text()).toContain('chatDailyLimit');
    expect(await stored()).toEqual(DEFAULT_SETTINGS);
  });
});
