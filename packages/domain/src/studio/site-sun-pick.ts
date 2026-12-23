import type { Coordinate } from '../format/areas';
import {
  type CalendarDay,
  type SunDay,
  type SunDayChip,
  sameCalendarDay,
  siteDayOf,
  siteMidnightMs,
  sunChipDay,
  sunDayChips,
  sunDayLightOf,
  sunLineSpanOf,
  sunSpanOf,
} from './site-sun';

const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;

/**
 * The time strip's pick: the day picked — a chip's, or a date of the person's
 * own — and the moment on its day line, kept on the line; as it opens, as it opens again, on
 * another day, and slid. The pick is the moment's, never stored.
 */

/**
 * The day picked and the moment on it: one of the chips' days — which follows the chips, so Today
 * moves on at midnight — or a date of the person's own (board frame 6).
 */
export type SunPick =
  | { readonly day: SunDay; readonly atMs: number }
  | { readonly day: 'date'; readonly on: CalendarDay; readonly atMs: number };

/** What a pick is on, apart from its moment: a chip's key, or the date itself. */
export type SunPicked = SunDay | CalendarDay;

/** The day of a pick, the same value through every moment of it: a play works its day once. */
export const sunPickedOf = (pick: SunPick): SunPicked => (pick.day === 'date' ? pick.on : pick.day);

/** The calendar day a pick is on: its own date, or its chip's as the chips stand now. */
function dateOf(pick: SunPick, chips: readonly SunDayChip[]): CalendarDay | null {
  return pick.day === 'date' ? pick.on : sunChipDay(chips, pick.day);
}

/** How long after its day's midnight a pick stands: its clock time; midday where its day is not known. */
function intoDayOf(pick: SunPick, chips: readonly SunDayChip[], timeZone: string): number {
  const from = dateOf(pick, chips);
  return from === null ? MS_PER_DAY / 2 : pick.atMs - siteMidnightMs(timeZone, from);
}

/** The middle of a day of the site's clock: where a pick lands when the sun stays down. */
const middayOf = (timeZone: string, on: CalendarDay) =>
  siteMidnightMs(timeZone, on) + MS_PER_DAY / 2;

/** A moment kept on the day's line (first to last light): on it, or at its nearer end. */
function onLine(atMs: number, place: Coordinate, timeZone: string, on: CalendarDay): number {
  const span = sunLineSpanOf(place, timeZone, on);
  if (span === null) return middayOf(timeZone, on);
  return Math.min(span.toMs, Math.max(span.fromMs, atMs));
}

/**
 * The bar as it opens: today, at the site's now — or, before first light and after last light, at
 * the middle of today's sun.
 */
export function sunPickOpened(place: Coordinate, timeZone: string, nowMs: number): SunPick {
  const today = siteDayOf(timeZone, nowMs);
  // On the line (first to last light) it opens at now; in the dark, at the middle of the sun's day.
  const line = sunLineSpanOf(place, timeZone, today);
  const span = sunSpanOf(sunDayLightOf(place, timeZone, today)) ?? line;
  const inside = line !== null && nowMs >= line.fromMs && nowMs <= line.toMs;
  const atMs = span === null ? middayOf(timeZone, today) : (span.fromMs + span.toMs) / 2;
  return { day: 'today', atMs: inside ? nowMs : Math.round(atMs) };
}

/** A day at a clock time — so long after its midnight — kept within its sun. */
function pickOn(
  day: SunPick['day'],
  on: CalendarDay,
  intoDayMs: number,
  place: Coordinate,
  timeZone: string,
): SunPick {
  const atMs = onLine(siteMidnightMs(timeZone, on) + intoDayMs, place, timeZone, on);
  return day === 'date' ? { day, on, atMs } : { day, atMs };
}

/** A pick kept past a close, with the now its day chips were read at: its own day is known by it. */
export interface SunPickKept {
  readonly pick: SunPick;
  readonly nowMs: number;
}

/**
 * The strip opened again (B1): on the pick the person made — its day as the chips name it now, so
 * Today moves on past midnight, at the clock time it was left at — so a close, or a change of
 * view, loses neither; with none kept, as it first opens. The clock time is counted from the
 * pick's own day's midnight, as its chips stood then: a line that ends after midnight (a northern
 * summer's sunset, the midnight sun) keeps its end.
 */
export function sunPickReopened(
  kept: SunPickKept | null,
  place: Coordinate,
  timeZone: string,
  nowMs: number,
): SunPick {
  if (kept === null) return sunPickOpened(place, timeZone, nowMs);
  const { pick } = kept;
  const to = dateOf(pick, sunDayChips(place.latitude, siteDayOf(timeZone, nowMs)));
  if (to === null) return sunPickOpened(place, timeZone, nowMs);
  const then = sunDayChips(place.latitude, siteDayOf(timeZone, kept.nowMs));
  return pickOn(pick.day, to, intoDayOf(pick, then, timeZone), place, timeZone);
}

/**
 * The pick as the site's own clock becomes known under it (the company's clock stands in until the
 * site data names the site's): the same instant, where it lies on its day's line by that clock;
 * else brought onto the line. The same pick where nothing moves.
 */
export function sunPickOnLine(
  pick: SunPick,
  place: Coordinate,
  timeZone: string,
  nowMs: number,
): SunPick {
  const on = dateOf(pick, sunDayChips(place.latitude, siteDayOf(timeZone, nowMs)));
  if (on === null) return pick;
  const atMs = onLine(pick.atMs, place, timeZone, on);
  return atMs === pick.atMs ? pick : { ...pick, atMs };
}

/** Another day chip: the same clock time on that day, kept within its sun. */
export function sunPickDay(
  pick: SunPick,
  day: SunDay,
  place: Coordinate,
  timeZone: string,
  nowMs: number,
): SunPick {
  const chips = sunDayChips(place.latitude, siteDayOf(timeZone, nowMs));
  const to = sunChipDay(chips, day);
  if (to === null) return pick;
  return pickOn(day, to, intoDayOf(pick, chips, timeZone), place, timeZone);
}

/**
 * A date of the person's own (board frame 6): the same clock time on that date, kept within its
 * sun. A date that is a chip's own day is that chip's — its chip lights, not the date's.
 */
export function sunPickDate(
  pick: SunPick,
  on: CalendarDay,
  place: Coordinate,
  timeZone: string,
  nowMs: number,
): SunPick {
  const chips = sunDayChips(place.latitude, siteDayOf(timeZone, nowMs));
  const chip = chips.find((each) => sameCalendarDay(each.on, on));
  return pickOn(chip?.key ?? 'date', on, intoDayOf(pick, chips, timeZone), place, timeZone);
}

/**
 * The handle moved to `minutes` after sunrise, kept on the line. It moves a minute a step and a
 * day is seldom a whole count of minutes long, so its last step is the line's end: sunset.
 */
export function sunPickSlid(
  pick: SunPick,
  line: { readonly fromMs: number; readonly toMs: number; readonly spanMinutes: number },
  minutes: number,
): SunPick {
  if (minutes >= Math.floor(line.spanMinutes)) return { ...pick, atMs: line.toMs };
  return { ...pick, atMs: Math.max(line.fromMs, line.fromMs + minutes * MS_PER_MINUTE) };
}
