import { routedWindowIds, type RoutedWindowId } from '@/core/routing/windowRoutes';

export const mentionedWindow = (
  answer: string,
  titles: Record<RoutedWindowId, string>
): RoutedWindowId | undefined =>
  routedWindowIds
    .map((id) => ({ id, position: answer.indexOf(titles[id]) }))
    .filter(({ position }) => position >= 0)
    .sort((first, second) => first.position - second.position)[0]?.id;
