import { useSyncExternalStore } from 'react';

const minuteInMs = 60_000;

const subscribeToTicks = (onTick: () => void) => {
  const timer = setInterval(onTick, 1000);
  return () => clearInterval(timer);
};

const currentMinute = () => Math.floor(Date.now() / minuteInMs);

const prerenderMinute = () => null;

export const useMinuteClock = (): Date | null => {
  const minute = useSyncExternalStore(subscribeToTicks, currentMinute, prerenderMinute);
  return minute === null ? null : new Date(minute * minuteInMs);
};
