import type { SiteSettings } from '../settings/siteSettings';

export interface SettingsReader {
  load(): Promise<SiteSettings>;
}

export interface SettingsStore extends SettingsReader {
  save(settings: SiteSettings): Promise<void>;
}
