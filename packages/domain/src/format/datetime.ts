import type { UiLanguage } from './languages';
import { type FormatPack, withLatinDigits } from './pack';
import { localMinutes } from './zone';

/**
 * The ONE date and time implementation. No surface composes a date string,
 * and no surface renders a user-facing time in any zone but the tenant's.
 *
 * `03/04` is two different days in two markets and looks correct in both, so the ORDER is the market's
 * pattern (`pack.datePatterns`). The reader's language gives the month's and the weekday's NAME and
 * nothing else: `12 Mar 2026` reads `12 मार्च 2026` in Marathi.
 *
 * A name is asked for ALONE, in the Gregorian calendar. Asked for beside a day, the iPhone's engine
 * gives half a word in some languages (`thg` for March in Vietnamese), and Japanese gives `3`.
 *
 * `timeZone` is passed to every Intl call on purpose. Omit it and the value renders in the
 * DEVICE's zone: an 09:00 slot read as 03:30 by a person whose device is abroad.
 */

/** Reference dates for NAMES ONLY, read in UTC so no zone can shift them by a day. */
const NAME_YEAR = 2021;
/** `2021-08-01` is a Sunday, which makes the weekday walk arithmetic instead of a lookup table. */
const SUNDAY = Date.UTC(2021, 7, 1);
const DAY_MS = 86_400_000;
const HHMM = /^([01]?\d|2[0-3]):([0-5]\d)$/;
const HAS_LETTER = /\p{L}/u;
/** Between two days of a range that share nothing but the line: a thin space each side. */
const TO = '\u2009–\u2009';

/**
 * Epoch milliseconds, or `null` for anything unparseable.
 *
 * `Date.parse` rather than `new Date(…)`: constructing a Date is how a clock read gets into a
 * pure package, so the Biome plugin `domain-clock` bans the spelling outright. Parsing a stamp the
 * caller already holds reads no clock, and `Intl.DateTimeFormat` formats an epoch directly.
 */
function toEpoch(value: string | Date | number): number | null {
  const epoch = typeof value === 'string' ? Date.parse(value) : Number(value);
  return Number.isNaN(epoch) ? null : epoch;
}

/** A day with no time of its own — `2026-03-12`. */
const BARE_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** All that a day needs of a pack. */
export type Zoned = Pick<FormatPack, 'timeZone'>;

/** The zone a value is written in: the tenant's; a bare day's is the one it is read in, so it stays itself. */
function zoneOf(pack: Zoned, value: string | Date | number): string {
  return typeof value === 'string' && BARE_DAY.test(value) ? 'UTC' : pack.timeZone;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

/** One formatter of a locale and its options, made once: making one costs far more than using it. */
function dateFormatOf(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = JSON.stringify([locale, options]);
  const made = formatters.get(key) ?? new Intl.DateTimeFormat(locale, options);
  formatters.set(key, made);
  return made;
}

type NameStyle = 'long' | 'short' | 'narrow';

/** One name in the reader's language: a month's or a weekday's, and nothing round it. */
function nameOf(
  language: UiLanguage,
  asked: { month: NameStyle } | { weekday: NameStyle },
  epoch: number,
): string {
  const locale = `${language}-u-ca-gregory-nu-latn`;
  return dateFormatOf(locale, { ...asked, timeZone: 'UTC' }).format(epoch);
}

/** A month's name, `month` from 1. Where the short name is only a number (Lithuanian `03`), the long one. */
function monthName(language: UiLanguage, month: number, style: NameStyle): string {
  const epoch = Date.UTC(NAME_YEAR, month - 1, 15);
  const name = nameOf(language, { month: style }, epoch);
  return HAS_LETTER.test(name) ? name : nameOf(language, { month: 'long' }, epoch);
}

interface Day {
  readonly year: number;
  readonly month: number;
  /** As it is printed: one day, or the two ends of a range. */
  readonly day: string;
}

function dayOf(pack: FormatPack, value: string | Date | number): Day | null {
  const [year, month, day] = dayAt(pack, value).split('-').map(Number);
  if (year === undefined || month === undefined || day === undefined) return null;
  return { year, month, day: String(day) };
}

/** Whether the language puts a dot after a day before a month's name: `31. März`, and `31 March`. */
function hasDayDot(language: UiLanguage): boolean {
  const asked = { day: 'numeric', month: 'long', timeZone: 'UTC' } as const;
  return /\d\./.test(dateFormatOf(`${language}-u-ca-gregory-nu-latn`, asked).format(SUNDAY));
}

/** A market's pattern with its parts put in. Its dot before a month's name only for who writes it so. */
function written(pattern: string, day: Day, language: UiLanguage, style: NameStyle): string {
  return pattern
    .replace('{day}. {month}', () => (hasDayDot(language) ? '{day}. {month}' : '{day} {month}'))
    .replace('{day}', day.day)
    .replace('{dd}', day.day.padStart(2, '0'))
    .replace('{mm}', String(day.month).padStart(2, '0'))
    .replace('{year}', String(day.year))
    .replace('{month}', () => monthName(language, day.month, style));
}

/** `2026-03-12` → `12 Mar 2026` under the IN pack, on the tenant's zone. */
export function formatDate(
  pack: FormatPack,
  value: string | Date | number,
  language: UiLanguage,
): string {
  const day = dayOf(pack, value);
  if (day === null) return typeof value === 'string' ? value : '';
  return written(pack.datePatterns.full, day, language, 'short');
}

/** `2026-03-12` → `12 March 2026`, as a paper says it. */
export function formatLongDate(
  pack: FormatPack,
  value: string | Date | number,
  language: UiLanguage,
): string {
  const day = dayOf(pack, value);
  return day === null ? '' : written(pack.datePatterns.long, day, language, 'long');
}

/** The part of a day-first pattern that says the day, `{dd}.` in `{dd}.{mm}.{year}`, or `null`. */
function dayAlone(pattern: string): string | null {
  const day = pattern.search(/\{(?:day|dd)\}/);
  const month = pattern.search(/\{(?:month|mm)\}/);
  return day < month ? pattern.slice(0, month).trimEnd() : null;
}

/** `2026-03-01`, `2026-03-31` → `1–31 Mar 2026`: what both ends share is said once. */
export function formatDateRange(
  pack: FormatPack,
  from: string,
  to: string,
  language: UiLanguage,
): string {
  const [start, end] = [dayOf(pack, from), dayOf(pack, to)];
  if (start === null || end === null) return '';
  const { full, dayMonth } = pack.datePatterns;
  const say = (pattern: string, day: Day) => written(pattern, day, language, 'short');
  const sameMonth = start.year === end.year && start.month === end.month;
  if (sameMonth && start.day === end.day) return say(full, start);
  const first = dayAlone(full);
  if (sameMonth && first !== null) return `${say(first, start)}–${say(full, end)}`;
  if (sameMonth) return say(full, { ...end, day: `${start.day}–${end.day}` });
  if (start.year !== end.year || !full.includes(dayMonth)) {
    return `${say(full, start)}${TO}${say(full, end)}`;
  }
  const both = `${say(dayMonth, start)}${TO}${say(dayMonth, end)}`;
  return say(full.split(dayMonth).join('{day}'), { ...end, day: both });
}

/** `2026-08-30` → `30 Aug`: a date close enough that its year goes without saying. */
export function formatDayMonth(
  pack: FormatPack,
  value: string | number,
  language: UiLanguage,
): string {
  const day = dayOf(pack, value);
  return day === null ? '' : written(pack.datePatterns.dayMonth, day, language, 'short');
}

/** `2026-08-17` → `Monday`, or `Mon`: the day's name in the reader's words, on the tenant's zone. */
export function formatWeekday(
  pack: FormatPack,
  value: string | number,
  language: UiLanguage,
  style: 'long' | 'short' = 'long',
): string {
  const day = dayOf(pack, value);
  if (day === null) return '';
  return nameOf(language, { weekday: style }, Date.UTC(day.year, day.month - 1, Number(day.day)));
}

/**
 * What the tenant's wall clock read at an instant, by the pack's clock — `16:12` or `4:12 PM`.
 * An event's time (an item emitted, a call placed), where `formatTime` takes a slot's digits.
 */
export function formatClockAt(pack: FormatPack, value: string | number): string {
  const hhmm = timeAt(pack, value);
  return hhmm === '' ? '' : formatTime(pack, hhmm);
}

/** The time the company's clock shows at an instant, as `HH:mm`. */
export function timeAt({ timeZone }: Zoned, value: string | number): string {
  const epoch = toEpoch(value);
  if (epoch === null) return '';
  const minutes = localMinutes(epoch, timeZone);
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/** The company's day an instant falls on, as `YYYY-MM-DD`; a bare day is its own. */
export function dayAt(pack: Zoned, value: string | Date | number): string {
  const epoch = toEpoch(value);
  if (epoch === null) return '';
  // Sweden writes a day as ISO does.
  return dateFormatOf(withLatinDigits('sv-SE'), { timeZone: zoneOf(pack, value) }).format(epoch);
}

/** A calendar's own heading — `March 2026`. */
export function formatMonthYear(
  pack: FormatPack,
  value: string | Date | number,
  language: UiLanguage,
): string {
  const day = dayOf(pack, value);
  return day === null ? '' : written(pack.datePatterns.monthYear, day, language, 'long');
}

/**
 * `17:00` → `17:00` or `5:00 PM`, by the pack's clock. Storage stays 24-hour either way.
 *
 * Takes wall-clock digits rather than an instant: an opening hour IS a wall
 * clock on the tenant's zone, and converting it through an instant would move it.
 */
export function formatTime(pack: FormatPack, hhmm: string): string {
  const match = HHMM.exec(hhmm.trim());
  const hours = match?.[1];
  const minutes = match?.[2];
  if (hours === undefined || minutes === undefined) return hhmm;
  const hour = Number(hours);
  if (pack.clock === '24h') return `${String(hour).padStart(2, '0')}:${minutes}`;
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** 12 month names in calendar order — `long` for a heading, `short` for a compact strip. */
export function monthNames(language: UiLanguage, style: NameStyle = 'long'): string[] {
  return Array.from({ length: 12 }, (_, month) => monthName(language, month + 1, style));
}

/** 7 weekday names STARTING AT THIS MARKET'S FIRST DAY — a grid's column order, not Monday's. */
export function weekdayNames(
  pack: FormatPack,
  language: UiLanguage,
  style: NameStyle = 'narrow',
): string[] {
  /* 7 (Sunday) → 0, 1 (Monday) → 1: the ISO number mapped onto the reference walk. */
  const start = pack.firstDayOfWeek % 7;
  return Array.from({ length: 7 }, (_, offset) =>
    nameOf(language, { weekday: style }, SUNDAY + (start + offset) * DAY_MS),
  );
}
