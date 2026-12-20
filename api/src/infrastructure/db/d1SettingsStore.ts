import type { SettingsStore } from '../../ports/settingsStore';
import { siteSettingsSchema, type SiteSettings } from '../../settings/siteSettings';
import type { Database } from './createDb';
import { settings } from './schema';
import { incoming } from './sqlUpsert';
import { isoNow } from './sqlTime';

export class D1SettingsStore implements SettingsStore {
  constructor(private readonly db: Database) {}

  async load(): Promise<SiteSettings> {
    const rows = await this.db.select({ key: settings.key, value: settings.value }).from(settings);
    return siteSettingsSchema.parse(Object.fromEntries(rows.map(({ key, value }) => [key, value])));
  }

  async save(changed: SiteSettings): Promise<void> {
    await this.db
      .insert(settings)
      .values(Object.entries(changed).map(([key, value]) => ({ key, value })))
      .onConflictDoUpdate({
        target: settings.key,
        set: { value: incoming(settings.value), updatedAt: isoNow },
      });
  }
}
