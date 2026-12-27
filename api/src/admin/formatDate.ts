import { HOME_TIME_ZONE } from '../applications/idleDays';

const formatter = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: HOME_TIME_ZONE, ...options });

const year = formatter({ year: 'numeric' });
const dayAndMonth = formatter({ day: 'numeric', month: 'short' });
const fullDate = formatter({ day: 'numeric', month: 'short', year: 'numeric' });
const clock = formatter({ hour: '2-digit', minute: '2-digit' });
const monthAndYear = formatter({ month: 'short', year: 'numeric' });

export const formatDate = (iso: string, now: Date = new Date()): string => {
  const date = new Date(iso);
  const isThisYear = year.format(date) === year.format(now);
  return (isThisYear ? dayAndMonth : fullDate).format(date);
};

export const formatTime = (iso: string, now?: Date): string =>
  `${formatDate(iso, now)}, ${clock.format(new Date(iso))}`;

export const formatMonth = (month: string): string => monthAndYear.format(new Date(month));
