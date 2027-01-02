import { dayAfter } from './instant';
import type { UiLanguage } from './languages';
import { spokenDaysOf } from './spoken-days';

const YEAR_DAYS = 365;
const COUNTED_DAYS = 30;
const WEEK_DAYS = 7;
const THURSDAY = 4;
const DAY_HOURS = 24;
const MONTHS = 12;

/** A day that a word names. */
export interface NamedDay {
  /** `null`: the words hold the name of a day and mean none. */
  readonly day: string | null;
  /** Said from today: "tomorrow". Left in a sentence, it is wrong the day after. */
  readonly isNear: boolean;
}

/** What is typed for days and hours, ready to look up. */
export interface DayWords {
  readonly names: ReadonlyMap<string, NamedDay>;
  /** The most words that one name has. */
  readonly longest: number;
  /** The parts of a day and the hours of each: "शाम", "abends". */
  readonly parts: ReadonlyMap<string, ReadonlySet<number>>;
  readonly after: readonly string[];
  readonly between: readonly string[];
}

type Plain = (word: string) => string;
const atNoon = (day: string) => Date.parse(`${day}T12:00:00Z`);
// January 1970 began on a Thursday, and a week begins on Monday.
const weekdayOf = (day: string) =>
  ((Math.floor(atNoon(day) / 86_400_000) + THURSDAY - 1) % WEEK_DAYS) + 1;

/**
 * Every way the calendars of these languages name a day of the next year, and that day, and the forms
 * people type beside them (`spoken-days.ts`). The first language wins where two share a word.
 */
export function dayWords(languages: readonly UiLanguage[], today: string, plain: Plain): DayWords {
  const names = new Map<string, NamedDay>();
  const keyOf = (name: string) => name.split(/\s+/u).map(plain).join(' ');
  const add = (name: string, plus: number | null, isNear: boolean) => {
    const key = keyOf(name);
    if (names.has(key)) return;
    names.set(key, { day: plus === null ? null : dayAfter(today, plus), isNear });
  };
  /** The next one, never today: who means today says so. */
  const untilWeekday = (wanted: number) =>
    ((wanted - weekdayOf(today) + WEEK_DAYS - 1) % WEEK_DAYS) + 1;
  const spoken = spokenDaysOf(languages);
  for (const [name, plus] of Object.entries(spoken.near)) add(name, plus, true);
  for (const language of new Set(languages)) {
    for (const [name, plus] of nearDays(language)) add(name, plus, true);
    add(nextWeekIn(language), untilWeekday(1), true);
    const long = dayFormat(language, { weekday: 'long' });
    for (let plus = 1; plus <= WEEK_DAYS; plus += 1) add(long(dayAfter(today, plus)), plus, false);
    for (const [name, plus] of datesOfYear(language, today)) add(name, plus, false);
  }
  for (const [name, weekday] of Object.entries(spoken.weekdays)) {
    add(name, untilWeekday(weekday), false);
  }
  const parts = new Map<string, Set<number>>();
  for (const [name, hours] of [...partsOf(languages), ...Object.entries(spoken.parts)]) {
    const all = parts.get(plain(name)) ?? new Set();
    for (let hour = hours[0]; hour < hours[1]; hour += 1) all.add(hour);
    parts.set(plain(name), all);
  }
  return {
    names,
    longest: Math.max(...[...names.keys()].map((name) => name.split(' ').length)),
    parts,
    after: spoken.after,
    between: spoken.between,
  };
}

function dayFormat(language: string, options: Intl.DateTimeFormatOptions) {
  const format = new Intl.DateTimeFormat(language, { ...options, timeZone: 'UTC' });
  return (day: string) => format.format(atNoon(day));
}

const nextWeekIn = (language: string) =>
  new Intl.RelativeTimeFormat(language, { numeric: 'auto' }).format(1, 'week');

/** "tomorrow", "in 2 days". */
function* nearDays(language: string): Generator<readonly [string, number]> {
  const near = new Intl.RelativeTimeFormat(language, { numeric: 'auto' });
  const counted = new Intl.RelativeTimeFormat(language, { numeric: 'always' });
  for (let plus = 0; plus <= COUNTED_DAYS; plus += 1) {
    yield [near.format(plus, 'day'), plus];
    if (plus > 0) yield [counted.format(plus, 'day'), plus];
  }
}

/** "15 January", "Jan 15", with the month's whole name and its short one. */
function* datesOfYear(language: string, today: string): Generator<readonly [string, number]> {
  const formats = (['long', 'short'] as const).map((month) => dayFormat(language, { month }));
  const monthNames = Array.from({ length: MONTHS }, (_, at) => {
    const day = `${today.slice(0, 4)}-${String(at + 1).padStart(2, '0')}-15`;
    return [...new Set(formats.map((format) => format(day)))];
  });
  for (let plus = 0; plus <= YEAR_DAYS; plus += 1) {
    const day = dayAfter(today, plus);
    const number = String(Number(day.slice(-2)));
    for (const month of monthNames[Number(day.slice(5, 7)) - 1] ?? []) {
      yield [`${number} ${month}`, plus];
      yield [`${month} ${number}`, plus];
    }
  }
}

/** What each language's own clock calls the hours. */
function* partsOf(
  languages: readonly string[],
): Generator<readonly [string, readonly [number, number]]> {
  for (const language of new Set(languages)) {
    const clock = new Intl.DateTimeFormat(language, {
      hour: 'numeric',
      hourCycle: 'h12',
      dayPeriod: 'long',
      timeZone: 'UTC',
    });
    for (let hour = 0; hour < DAY_HOURS; hour += 1) {
      const name = clock
        .formatToParts(Date.UTC(1970, 0, 1, hour))
        .find(({ type }) => type === 'dayPeriod')?.value;
      if (name !== undefined && !/\s/u.test(name)) yield [name, [hour, hour + 1]];
    }
  }
}
