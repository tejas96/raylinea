import { dayAt, type Zoned } from '../format/datetime';
import { dayAfter, instantOf } from '../format/instant';
import { localMinutes } from '../format/zone';
import type { ChannelsPack, DayHours, WeekHours } from './pack';

const HOUR_MINUTES = 60;
const WEEK_DAYS = 7;
const SUNDAY = 0;
const SATURDAY = 6;
const DAY_MS = 86_400_000;
/** 1 January 1970 was a Thursday. */
const FIRST_DAY = 4;

const minutesOf = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * HOUR_MINUTES + minutes;
};

/** 0 is Sunday. */
const weekdayOf = (day: string) => (Date.parse(day) / DAY_MS + FIRST_DAY) % WEEK_DAYS;

function hoursOn(hours: WeekHours, day: string): DayHours | null {
  const weekday = weekdayOf(day);
  if (weekday === SUNDAY) return hours.sunday;
  return weekday === SATURDAY ? hours.saturday : hours.workdays;
}

/** The hours for adverts where the customer is. */
export function advertHoursIn(pack: ChannelsPack, region: string | null): WeekHours {
  return pack.advertHoursByRegion[region ?? ''] ?? pack.advertHours;
}

/**
 * The first instant from `at` on that is inside the hours, on the clock of the customer's place: `at`
 * itself when it is inside already, `null` when no day of the week has any.
 */
export function nextContactAt(hours: WeekHours, zoned: Zoned, at: number): number | null {
  const today = dayAt(zoned, at);
  const now = localMinutes(at, zoned.timeZone);
  for (let ahead = 0; ahead <= WEEK_DAYS; ahead += 1) {
    const day = dayAfter(today, ahead);
    const open = hoursOn(hours, day);
    if (open === null) continue;
    const from = minutesOf(open.from);
    if (ahead > 0 || now < from) return instantOf(zoned, day, from);
    if (now < minutesOf(open.to)) return at;
  }
  return null;
}
