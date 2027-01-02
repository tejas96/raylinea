import type { Zoned } from '../format/datetime';
import { dayAt, timeAt } from '../format/datetime';
import { dayAfter, instantOf, minutesOf, weekdayOf } from '../format/instant';
import { workDaysOf } from '../format/week';

/** When the people of a company talk to customers. */
export interface WorkHours {
  /** `HH:MM`. */
  readonly from: string;
  readonly to: string;
  /** 0 is Sunday. */
  readonly days: readonly number[];
}

const START = { from: '09:00', to: '18:00' } as const;
/** When nobody named a time: people are at their desk, and the first calls of the day are done. */
export const MORNING = '10:00';
const WEEK_DAYS = 7;
const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

export const startHours = (country: string): WorkHours => ({ ...START, days: workDaysOf(country) });

const isOpen = (hours: Pick<WorkHours, 'days'>, day: string) => hours.days.includes(weekdayOf(day));

/** The day itself, or the next one on which the company works. */
export function workdayFrom(hours: Pick<WorkHours, 'days'>, day: string): string {
  for (let ahead = 0; ahead < WEEK_DAYS; ahead += 1) {
    const next = dayAfter(day, ahead);
    if (isOpen(hours, next)) return next;
  }
  return day;
}

/** A moment as a follow-up is stored. */
export interface DayTime {
  readonly dueOn: string;
  /** `HH:MM`. */
  readonly dueTime: string;
}

const morningOf = (hours: WorkHours, day: string): DayTime => ({
  dueOn: workdayFrom(hours, day),
  dueTime: hours.from > MORNING || hours.to <= MORNING ? hours.from : MORNING,
});

/** The steps by which a follow-up is put off. */
export const PUT_OFFS = ['twoHours', 'tomorrow', 'threeDays', 'nextWeek'] as const;
export type PutOff = (typeof PUT_OFFS)[number];
const DAYS = { tomorrow: 1, threeDays: 3 } as const;
const MONDAY = 1;

/** Where a follow-up lands that is put off now: always when the company works. */
export function putOffTo(putOff: PutOff, hours: WorkHours, zoned: Zoned, now: number): DayTime {
  const today = dayAt(zoned, now);
  if (putOff === 'twoHours') {
    const at = now + 2 * HOUR_MS;
    const day = dayAt(zoned, at);
    const time = timeAt(zoned, at);
    if (!isOpen(hours, day) || time > hours.to) return morningOf(hours, dayAfter(day, 1));
    return { dueOn: day, dueTime: time < hours.from ? hours.from : time };
  }
  if (putOff === 'nextWeek') {
    const toMonday = (WEEK_DAYS + MONDAY - weekdayOf(today)) % WEEK_DAYS || WEEK_DAYS;
    return morningOf(hours, dayAfter(today, toMonday));
  }
  return morningOf(hours, dayAfter(today, DAYS[putOff]));
}

/** The follow-up that makes itself some days after an offer went out. */
export const followUpAfter = (hours: WorkHours, day: string, days: number): DayTime =>
  morningOf(hours, dayAfter(day, days));

/** The days a company can choose for it. */
export const FOLLOW_UP_DAYS = [2, 3, 7] as const;

/** The minutes of a day that lie inside the hours, from one clock time to another. */
const openMinutes = ({ from, to }: WorkHours, start: number, end: number) =>
  Math.max(0, Math.min(end, minutesOf(to)) - Math.max(start, minutesOf(from)));

const DAY_MINUTES = 24 * 60;
/** Longer than this is not counted hour by hour: a lead that nobody called in a year is simply late. */
const DAYS_COUNTED = 400;

/** How many working minutes lie between two moments: a lead of Saturday night is not late on Sunday. */
export function workMinutesBetween(
  hours: WorkHours,
  zoned: Zoned,
  from: number,
  to: number,
): number {
  const first = dayAt(zoned, from);
  const last = dayAt(zoned, to);
  let minutes = 0;
  let day = first;
  for (let count = 0; day <= last && count < DAYS_COUNTED; count += 1) {
    const start = day === first ? minutesOf(timeAt(zoned, from)) : 0;
    const end = day === last ? minutesOf(timeAt(zoned, to)) : DAY_MINUTES;
    if (isOpen(hours, day)) minutes += openMinutes(hours, start, end);
    day = dayAfter(day, 1);
  }
  return minutes;
}

/** The moment at which the working minutes since `from` are used up. */
export function workMomentAfter(
  hours: WorkHours,
  zoned: Zoned,
  from: number,
  minutes: number,
): number {
  let left = minutes;
  let day = dayAt(zoned, from);
  let start = minutesOf(timeAt(zoned, from));
  for (let count = 0; count < DAYS_COUNTED; count += 1) {
    const open = isOpen(hours, day) ? openMinutes(hours, start, DAY_MINUTES) : 0;
    if (open >= left && open > 0) {
      return instantOf(zoned, day, Math.max(start, minutesOf(hours.from)) + left);
    }
    left -= open;
    day = dayAfter(day, 1);
    start = 0;
  }
  return from + minutes * MINUTE_MS;
}

/** One working hour until the first answer, unless the company says another time. */
export const ANSWER_MINUTES = 60;
export const ANSWER_MINUTES_MAX = 10_080;
/** What a company is offered to choose from. */
export const ANSWER_TIMES = [15, 30, 60, 120, 240, 480] as const;
export const FOLLOW_UP_TIMES = [2, 3, 7] as const;
