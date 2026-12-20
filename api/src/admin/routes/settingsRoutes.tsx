import { Hono } from 'hono';
import { createDb } from '../../infrastructure/db/createDb';
import { D1SettingsStore } from '../../infrastructure/db/d1SettingsStore';
import { describeProblems, settingsForm } from '../adminForms';
import type { AdminBindings, AdminEnv } from '../adminEnv';
import { SettingsPage } from '../pages/SettingsPage';

const settingsStore = (env: AdminBindings) => new D1SettingsStore(createDb(env));

export const settingsRoutes = new Hono<AdminEnv>()
  .get('/', async (c) => {
    const settings = await settingsStore(c.env).load();
    return c.html(<SettingsPage settings={settings} saved={c.req.query('saved') === '1'} />);
  })
  .post('/', async (c) => {
    const store = settingsStore(c.env);
    const submitted = settingsForm.safeParse(await c.req.parseBody());
    if (!submitted.success) {
      const problems = describeProblems(submitted.error);
      return c.html(<SettingsPage settings={await store.load()} problems={problems} />, 400);
    }
    await store.save(submitted.data);
    return c.redirect('/settings?saved=1', 303);
  });
