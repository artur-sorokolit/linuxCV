import type { SettingsReader } from '../ports/settingsStore';
import type { SiteSettings } from './siteSettings';

interface CachedCopy {
  settings: Promise<SiteSettings>;
  loadedAt: number;
}

export class CachedSettings implements SettingsReader {
  private copy: CachedCopy | undefined;

  constructor(
    private readonly store: SettingsReader,
    private readonly ttlMs: number,
    private readonly now: () => number = Date.now
  ) {}

  load(): Promise<SiteSettings> {
    if (!this.copy || this.now() - this.copy.loadedAt >= this.ttlMs) {
      this.copy = { settings: this.loadForgettingFailures(), loadedAt: this.now() };
    }
    return this.copy.settings;
  }

  private async loadForgettingFailures(): Promise<SiteSettings> {
    try {
      return await this.store.load();
    } catch (error) {
      this.copy = undefined;
      throw error;
    }
  }
}
