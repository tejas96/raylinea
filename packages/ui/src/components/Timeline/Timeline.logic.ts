import type { ISODate } from '../DatePicker/DatePicker.types';
import { dayOf, isoOf } from '../DatePicker/iso-day';
import type { TimelineEntry } from './Timeline.types';

export interface TimelineDay {
  readonly day: ISODate;
  readonly entries: readonly TimelineEntry[];
}

/** The entries by the day they fall on, in the order they come. */
export function daysOf(
  entries: readonly TimelineEntry[],
  dayAt: (at: string) => ISODate,
): readonly TimelineDay[] {
  const days = new Map<ISODate, TimelineEntry[]>();
  for (const entry of entries) {
    const day = dayAt(entry.at);
    const same = days.get(day);
    if (same === undefined) days.set(day, [entry]);
    else same.push(entry);
  }
  return [...days].map(([day, same]) => ({ day, entries: same }));
}

/** The day before, as "YYYY-MM-DD". */
export function dayBefore(day: ISODate): ISODate | undefined {
  const at = dayOf(day);
  if (at === undefined) return undefined;
  at.setDate(at.getDate() - 1);
  return isoOf(at);
}

/** The least room, in px, in which the hour has a column of its own; under it, it stands below the line. */
const HOUR_ROOM = 480;

export const hoursApart = (width: number | null): boolean => width !== null && width >= HOUR_ROOM;
