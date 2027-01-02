import { dayAfter } from './instant';

const YEAR_DAYS = 365;
const COUNTED_DAYS = 30;
const WEEK_DAYS = 7;
const THURSDAY = 4;
const DAY_HOURS = 24;

const atNoon = (day: string) => Date.parse(`${day}T12:00:00Z`);

/**
 * Every way the language's own calendar names a day of the next year, and that day. Nothing is listed by
 * hand, so a new language is read on its first day. Short weekdays stay out: "sun" is more often the sun.
 */
export function dayNames(language: string, today: string, plain: (word: string) => string) {
  const names = new Map<string, string>();
  const add = (name: string, plus: number) => {
    const key = name.split(/\s+/u).map(plain).join(' ');
    if (!names.has(key)) names.set(key, dayAfter(today, plus));
  };
  const near = new Intl.RelativeTimeFormat(language, { numeric: 'auto' });
  const counted = new Intl.RelativeTimeFormat(language, { numeric: 'always' });
  for (let plus = 0; plus <= COUNTED_DAYS; plus += 1) {
    add(near.format(plus, 'day'), plus);
    if (plus > 0) add(counted.format(plus, 'day'), plus);
  }
  // January 1970 began on a Thursday, and a week begins on Monday.
  const weekday = (Math.floor(atNoon(today) / 86_400_000) + THURSDAY) % WEEK_DAYS;
  add(near.format(1, 'week'), ((WEEK_DAYS - weekday) % WEEK_DAYS) + 1);
  const of = (options: Intl.DateTimeFormatOptions) => {
    const format = new Intl.DateTimeFormat(language, { ...options, timeZone: 'UTC' });
    return (plus: number) => format.format(atNoon(dayAfter(today, plus)));
  };
  const long = of({ weekday: 'long' });
  for (let plus = 1; plus <= WEEK_DAYS; plus += 1) add(long(plus), plus);
  const months = [of({ month: 'long' }), of({ month: 'short' })];
  for (let plus = 0; plus <= YEAR_DAYS; plus += 1) {
    const number = String(Number(dayAfter(today, plus).slice(-2)));
    for (const month of months) {
      add(`${number} ${month(plus)}`, plus);
      add(`${month(plus)} ${number}`, plus);
    }
  }
  return names;
}

/** What the language calls the parts of a day, and the hours of each: "शाम", "abends". */
export function dayParts(language: string, plain: (word: string) => string) {
  const clock = new Intl.DateTimeFormat(language, {
    hour: 'numeric',
    hourCycle: 'h12',
    dayPeriod: 'long',
    timeZone: 'UTC',
  });
  const parts = new Map<string, Set<number>>();
  for (let hour = 0; hour < DAY_HOURS; hour += 1) {
    const name = clock
      .formatToParts(Date.UTC(1970, 0, 1, hour))
      .find(({ type }) => type === 'dayPeriod')?.value;
    if (name === undefined || /\s/u.test(name)) continue;
    const key = plain(name);
    parts.set(key, (parts.get(key) ?? new Set()).add(hour));
  }
  return parts;
}
