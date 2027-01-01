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
