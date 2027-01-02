import { dayAfter } from './instant';
import type { UiLanguage } from './languages';
import { type SpokenDays, spokenDaysOf } from './spoken-days';

const YEAR_DAYS = 365;
const COUNTED_DAYS = 30;
const WEEK_DAYS = 7;
const THURSDAY = 4;
const DAY_HOURS = 24;
const MONTHS = 12;
const MONTH_DAYS = 31;

/** A day that a word names. */
export interface NamedDay {
  /** `null`: the words hold the name of a day and mean none. */
  readonly day: string | null;
  /** Said from today: "tomorrow". Left in a sentence, it is wrong the day after. */
  readonly isNear: boolean;
  /** "15th" is also a floor: it is a day only where a small word leads to it or follows it. */
  readonly isLoose?: true;
}

/** What is typed for days and hours, ready to look up. */
export interface DayWords {
  readonly names: ReadonlyMap<string, NamedDay>;
  /** The most words that one name has. */
  readonly longest: number;
  /** The parts of a day and the hours of each: "शाम", "abends". */
  readonly parts: ReadonlyMap<string, ReadonlySet<number>>;
  readonly between: readonly string[];
  /** The small words round a day, a time and a name, in each of the languages. */
  readonly small: Pick<SpokenDays, 'before' | 'after' | 'keep' | 'about' | 'who'>;
}

type Plain = (word: string) => string;

/** A year of names says the same few words thousands of times: each is made plain once. */
function onceEach(plain: Plain): Plain {
  const made = new Map<string, string>();
  return (word) => {
    const before = made.get(word);
    if (before !== undefined) return before;
    const now = plain(word);
    made.set(word, now);
    return now;
  };
}

const atNoon = (day: string) => Date.parse(`${day}T12:00:00Z`);
// January 1970 began on a Thursday, and a week begins on Monday.
const weekdayOf = (day: string) =>
  ((Math.floor(atNoon(day) / 86_400_000) + THURSDAY - 1) % WEEK_DAYS) + 1;

/**
 * Every way the calendars of these languages name a day of the next year, and that day, and the forms
 * people type beside them (`spoken-days.ts`). The first language wins where two share a word.
 */
export function dayWords(languages: readonly UiLanguage[], today: string, as: Plain): DayWords {
  const plain = onceEach(as);
  const names = new Map<string, NamedDay>();
  const keyOf = (name: string) => name.split(/\s+/u).map(plain).join(' ');
  const put = (name: string, named: NamedDay) => {
    const key = keyOf(name);
    if (!names.has(key)) names.set(key, named);
  };
  const days = Array.from({ length: YEAR_DAYS + 1 }, (_, plus) => dayAfter(today, plus));
  const add = (name: string, plus: number | null, isNear: boolean) =>
    put(name, { day: plus === null ? null : (days[plus] ?? dayAfter(today, plus)), isNear });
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
    for (const [name, plus] of datesOfYear(language, days, spoken)) add(name, plus, false);
  }
  for (const [name, day] of daysOfMonth(today, spoken)) {
    put(name, { day, isNear: false, isLoose: true });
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
    between: spoken.between,
    small: spoken,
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

/** "15 January", "Jan 15", "15th of January", with the month's whole name and its short one. */
function* datesOfYear(
  language: string,
  days: readonly string[],
  { ordinals }: SpokenDays,
): Generator<readonly [string, number]> {
  const formats = (['long', 'short'] as const).map((month) => dayFormat(language, { month }));
  const monthNames = Array.from({ length: MONTHS }, (_, at) => {
    const day = `1970-${String(at + 1).padStart(2, '0')}-15`;
    return [...new Set(formats.map((format) => format(day)))];
  });
  for (const [plus, day] of days.entries()) {
    const number = Number(day.slice(-2));
    const patterns = [`${number} *`, `* ${number}`, ...ordinals.withMonth(number)];
    for (const month of monthNames[Number(day.slice(5, 7)) - 1] ?? []) {
      for (const pattern of patterns) yield [pattern.replace('*', month), plus];
    }
  }
}

/** "the 15th", "15 तारीख": the next day with this number. */
function* daysOfMonth(
  today: string,
  { ordinals }: SpokenDays,
): Generator<readonly [string, string]> {
  for (let plus = 0; plus < 2 * MONTH_DAYS; plus += 1) {
    const day = dayAfter(today, plus);
    for (const name of ordinals.alone(Number(day.slice(-2)))) yield [name, day];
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
