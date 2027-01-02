'use client';
import { useT } from '../words';

const HOUR_MINUTES = 60;

/** A time of work as people say it: "25 min", "3 hours". */
export function useWorkTime(): (minutes: number) => string {
  const t = useT();
  return (minutes) =>
    minutes < HOUR_MINUTES
      ? t('figures.minutes', { count: minutes })
      : t('figures.hours', { count: Math.round((minutes / HOUR_MINUTES) * 2) / 2 });
}
