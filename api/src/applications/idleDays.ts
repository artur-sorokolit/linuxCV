const DAY_MS = 24 * 60 * 60 * 1000;
export const HOME_TIME_ZONE = 'Europe/London';

const homeDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: HOME_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export const todayAtHome = (now: Date = new Date()): string => homeDate.format(now);

export const daysBetween = (from: string, to: string): number =>
  Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);

export const idleDays = (lastActivityOn: string | null, today: string): number | null =>
  lastActivityOn === null ? null : daysBetween(lastActivityOn, today);
