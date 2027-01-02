import { dayAt, type Zoned } from './datetime';
import { localMinutes } from './zone';

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
const UTC: Zoned = { timeZone: 'UTC' };

/** Minutes from a day's midnight to what the company's clock shows at an instant. */
function shownAt(epoch: number, day: string, zoned: Zoned): number {
  const days = (Date.parse(dayAt(zoned, epoch)) - Date.parse(day)) / MINUTE_MS;
  return days + localMinutes(epoch, zoned.timeZone);
}

/**
 * The instant at which the company's clock shows a day and a time, `minutes` past its midnight. A time
 * that a clock change leaves out is read as the one an hour later.
 */
export function instantOf(zoned: Zoned, day: string, minutes: number): number {
  const asUtc = Date.parse(day) + minutes * MINUTE_MS;
  const first = asUtc - (shownAt(asUtc, day, zoned) - minutes) * MINUTE_MS;
  const second = first - (shownAt(first, day, zoned) - minutes) * MINUTE_MS;
  return Math.max(first, second);
}

/** The day `days` after one, both as `YYYY-MM-DD`. */
export function dayAfter(day: string, days: number): string {
  return dayAt(UTC, Date.parse(day) + days * DAY_MS);
}

/** 1 January 1970 was a Thursday. */
const FIRST_DAY = 4;
const WEEK_DAYS = 7;

/** 0 is Sunday. */
export const weekdayOf = (day: string): number =>
  (Date.parse(day) / DAY_MS + FIRST_DAY) % WEEK_DAYS;

/** The same date some months later, or the last day of a month that is shorter. */
export function monthsAfter(day: string, count: number): string {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  const last = dayAt(UTC, Date.UTC(year, month + count, 0));
  return `${last.slice(0, 8)}${String(Math.min(date, Number(last.slice(8)))).padStart(2, '0')}`;
}

/** Minutes past midnight of `HH:MM`. */
export const minutesOf = (time: string): number => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
};
