const STORAGE_KEY = 'linuxcv:visitor-id';

export const getVisitorId = (): string => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored) {
    return stored;
  }

  const created = crypto.randomUUID();
  localStorage.setItem(STORAGE_KEY, created);
  return created;
};
