export const routedWindowIds = [
  'about',
  'experience',
  'projects',
  'education',
  'tech',
  'contact',
] as const;

export type RoutedWindowId = (typeof routedWindowIds)[number];

export const isRoutedWindowId = (id: string): id is RoutedWindowId =>
  routedWindowIds.some((routedId) => routedId === id);

export const pathForWindow = (id: RoutedWindowId): string => `/${id}`;

export const windowIdForPath = (pathname: string): RoutedWindowId | undefined =>
  routedWindowIds.find((id) => pathForWindow(id) === pathname.replace(/\/+$/, ''));
