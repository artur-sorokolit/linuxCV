interface FilterStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export class SavedFilters {
  private readonly key: string;

  constructor(
    private readonly storage: FilterStorage,
    page: string
  ) {
    this.key = `filters:${page}`;
  }

  restore(address: string): URLSearchParams {
    return new URLSearchParams(address || (this.storage.getItem(this.key) ?? ''));
  }

  save(filters: URLSearchParams): void {
    this.storage.setItem(this.key, filters.toString());
  }
}
