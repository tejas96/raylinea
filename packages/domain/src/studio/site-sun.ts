import type { Coordinate } from '../format/areas';
import { isResolvable } from '../format/tenant-pack';
import { localDate, localOffsetMinutes } from '../format/zone';
import { type SunPosition, sunAt } from './sun';

/**
 * The time strip's days and hours: Winter, Summer, Equinox and Today for the
 * site's half of the globe, the day from sunrise to sunset on the site's own clock — its IANA time
 * zone read through the format slice's clock (`format/zone.ts`), so summer time is right — and the sun's path across it.
 */

/**
 * The day chips. North of 10° Winter is 21 Dec; south of −10° it is 21 Jun; between, where
 * winter and summer mean little, the chips read as their dates.
 */
export const SUN_DAYS = ['winter', 'summer', 'june', 'december', 'equinox', 'today'] as const;
export type SunDay = (typeof SUN_DAYS)[number];

/** A day of the year: month 1 to 12. */
export interface CalendarDay {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

export interface SunDayChip {
  readonly key: SunDay;
  readonly on: CalendarDay;
}

/** Within this of the equator the chips read as dates. */
const TROPICS_NAMED_FROM_DEG = 10;
const JUNE = 6;
const DECEMBER = 12;
const MARCH = 3;
const SOLSTICE_DAY = 21;
const EQUINOX_DAY = 20;

/** The four day chips for a site's latitude, in the year of `today`. */
export function sunDayChips(latitude: number, today: CalendarDay): SunDayChip[] {
  const { year } = today;
  const june = { year, month: JUNE, day: SOLSTICE_DAY };
  const december = { year, month: DECEMBER, day: SOLSTICE_DAY };
  const equinox: SunDayChip = { key: 'equinox', on: { year, month: MARCH, day: EQUINOX_DAY } };
  const now: SunDayChip = { key: 'today', on: today };
  if (Math.abs(latitude) < TROPICS_NAMED_FROM_DEG) {
    return [{ key: 'june', on: june }, { key: 'december', on: december }, equinox, now];
  }
  const north = latitude > 0;
  return [
    { key: 'winter', on: north ? december : june },
    { key: 'summer', on: north ? june : december },
    equinox,
    now,
  ];
}

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;
/**
 * The one horizon: the sun's top edge meets it with refraction, the sun's middle 0.833° below. The
 * day line's ends, the sun's disc, its bearing, its path and the scene's light all count the sun up
 * from here, so the end of the line is a sun on the horizon, never a set one.
 */
export const SUN_HORIZON_DEG = -0.833;

/** The sun is up at this height: over the one horizon. */
export const sunIsUp = (elevationDegrees: number) => elevationDegrees > SUN_HORIZON_DEG;
/** The day is searched in steps this long, then each crossing bisected to the second. */
const SEARCH_STEP_MS = 10 * MS_PER_MINUTE;
const BISECTIONS = 10;

/** The site clock's offset from UTC at an instant, in minutes (summer time included). */
export function zoneOffsetMinutes(timeZone: string, atMs: number): number {
  return localOffsetMinutes(atMs, timeZone);
}

/** The instant the site's clock reads midnight at the start of a day. */
export function siteMidnightMs(timeZone: string, on: CalendarDay): number {
  const utc = Date.UTC(on.year, on.month - 1, on.day);
  const guess = utc - zoneOffsetMinutes(timeZone, utc) * MS_PER_MINUTE;
  return utc - zoneOffsetMinutes(timeZone, guess) * MS_PER_MINUTE;
}

const HOURS_PER_ZONE = 15;
/** The widest zones the world uses, east and west of Greenwich. */
const ZONE_EAST_MAX = 14;
const ZONE_WEST_MAX = 12;

/**
 * The site's time zone: the one the data names, else the hour zone its longitude lies in: at sea,
 * where no country's clock runs, and on a device too old to know a zone that a country made since.
 * `Etc/GMT` counts the other way: GMT-5 is five hours east.
 */
export function siteTimeZoneOf(timeZone: string | null, longitude: number): string {
  if (timeZone !== null && isResolvable(timeZone)) return timeZone;
  const hours = Math.max(
    -ZONE_WEST_MAX,
    Math.min(ZONE_EAST_MAX, Math.round(longitude / HOURS_PER_ZONE)),
  );
  if (hours === 0) return 'Etc/UTC';
  return hours > 0 ? `Etc/GMT-${hours}` : `Etc/GMT+${-hours}`;
}

const two = (value: number) => String(value).padStart(2, '0');
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A calendar day as a date field writes it: `2027-02-14`. */
export const calendarDayIso = (on: CalendarDay): string =>
  `${String(on.year).padStart(4, '0')}-${two(on.month)}-${two(on.day)}`;

/** The day a date field's text names; `null` for text that is no day of the calendar. */
export function calendarDayOfIso(text: string): CalendarDay | null {
  const [, year, month, day] = ISO_DAY.exec(text)?.map(Number) ?? [];
  if (year === undefined || month === undefined || day === undefined) return null;
  // A day the calendar does not have (30 Feb, month 13) rolls over to another: it is no day.
  const real = localDate(Date.UTC(year, month - 1, day), 'Etc/UTC') === text;
  return real ? { year, month, day } : null;
}

/** The day the site's clock reads at an instant. */
export function siteDayOf(timeZone: string, atMs: number): CalendarDay {
  return calendarDayOfIso(localDate(atMs, timeZone)) ?? { year: 0, month: 1, day: 1 };
}

/** The hour and minute the site's clock reads at an instant. */
export function siteClockOf(timeZone: string, atMs: number): { hour: number; minute: number } {
  const local = atMs + zoneOffsetMinutes(timeZone, atMs) * MS_PER_MINUTE;
  const intoDay = ((local % MS_PER_DAY) + MS_PER_DAY) % MS_PER_DAY;
  return {
    hour: Math.floor(intoDay / MS_PER_HOUR),
    minute: Math.floor((intoDay % MS_PER_HOUR) / MS_PER_MINUTE),
  };
}

/**
 * A day of sun at the site: sunrise and sunset, or the polar night (the sun stays down) or the
 * midnight sun (it stays up), when the day has no crossing.
 */
export type SunDayLight =
  | { readonly kind: 'day'; readonly sunriseMs: number; readonly sunsetMs: number }
  | { readonly kind: 'polar_night' }
  | { readonly kind: 'midnight_sun'; readonly fromMs: number; readonly toMs: number };

/**
 * First and last light: the sun's middle 6° under the horizon, where the civil
 * dawn begins and the dusk ends. The day line runs between them; the sun is up only past the one
 * horizon (`sunIsUp`).
 */
export const FIRST_LIGHT_DEG = -6;

/** The sun is over a height (the one horizon, or first light's) at an instant. */
const over = (place: Coordinate, atMs: number, deg: number) =>
  sunAt(place, atMs).elevationDegrees > deg;

/**
 * The crossing between two instants, on its up side: the first whole millisecond the sun is up at
 * a sunrise, the last at a sunset — so the sun is up at both ends of the day line.
 */
function crossing(place: Coordinate, fromMs: number, toMs: number, deg: number): number {
  let low = fromMs;
  let high = toMs;
  const rising = !over(place, fromMs, deg);
  for (let i = 0; i < BISECTIONS; i += 1) {
    const middle = (low + high) / 2;
    if (over(place, middle, deg) === rising) high = middle;
    else low = middle;
  }
  return rising ? Math.ceil(high) : Math.floor(low);
}

/** The first time from `fromMs`, within `spanMs`, the sun rises (or sets); `null` for none. */
function nextCrossing(
  place: Coordinate,
  fromMs: number,
  spanMs: number,
  rising: boolean,
  deg: number = SUN_HORIZON_DEG,
): number | null {
  const to = fromMs + spanMs;
  let was = over(place, fromMs, deg);
  for (let at = fromMs; at < to; at += SEARCH_STEP_MS) {
    const next = Math.min(to, at + SEARCH_STEP_MS);
    const now = over(place, next, deg);
    if (rising ? !was && now : was && !now) return crossing(place, at, next, deg);
    was = now;
  }
  return null;
}

/**
 * The sun's day at the site on a day of its own calendar: its first sunrise and the sunset after
 * it, which may fall after midnight (Reykjavik in June sets at 00:04). With no sunrise that day it
 * is the polar night, or the midnight sun until it sets.
 */
export function sunDayLightOf(place: Coordinate, timeZone: string, on: CalendarDay): SunDayLight {
  const start = siteMidnightMs(timeZone, on);
  const end = start + MS_PER_DAY;
  const sunrise = nextCrossing(place, start, MS_PER_DAY, true);
  if (sunrise !== null) {
    const sunset = nextCrossing(place, sunrise, MS_PER_DAY, false);
    return sunset === null
      ? { kind: 'midnight_sun', fromMs: sunrise, toMs: end }
      : { kind: 'day', sunriseMs: sunrise, sunsetMs: sunset };
  }
  const sunset = nextCrossing(place, start, MS_PER_DAY, false);
  if (sunset !== null) return { kind: 'midnight_sun', fromMs: start, toMs: sunset };
  return over(place, start, SUN_HORIZON_DEG)
    ? { kind: 'midnight_sun', fromMs: start, toMs: end }
    : { kind: 'polar_night' };
}

/** The instant the sun stands lowest between two instants: a white night's darkest moment. */
function lowestSunOf(place: Coordinate, fromMs: number, toMs: number): number {
  const height = (atMs: number) => sunAt(place, atMs).elevationDegrees;
  let best = fromMs;
  let bestHeight = height(fromMs);
  for (let at = fromMs + SEARCH_STEP_MS; at <= toMs; at += SEARCH_STEP_MS) {
    const here = height(at);
    if (here < bestHeight) {
      best = at;
      bestHeight = here;
    }
  }
  let low = Math.max(fromMs, best - SEARCH_STEP_MS);
  let high = Math.min(toMs, best + SEARCH_STEP_MS);
  for (let i = 0; i < BISECTIONS; i += 1) {
    const early = low + (high - low) / 3;
    const late = high - (high - low) / 3;
    if (height(early) < height(late)) high = late;
    else low = early;
  }
  return Math.round((low + high) / 2);
}

/**
 * The span the day line runs: first light to last light, so dawn and dusk can be shown, always
 * holding the day's sunrise and sunset, even one after midnight. Where the sun never goes 6° under
 * (a white night) an end is the lowest sun before sunrise or after sunset. The whole day under the
 * midnight sun; the twilight alone in a polar night that has one; none where the sky stays dark.
 */
export function sunLineSpanOf(
  place: Coordinate,
  timeZone: string,
  on: CalendarDay,
): { fromMs: number; toMs: number } | null {
  const start = siteMidnightMs(timeZone, on);
  const end = start + MS_PER_DAY;
  const light = sunDayLightOf(place, timeZone, on);
  if (light.kind === 'day') {
    const { sunriseMs, sunsetMs } = light;
    const night = MS_PER_DAY / 2;
    return {
      fromMs:
        nextCrossing(place, start, sunriseMs - start, true, FIRST_LIGHT_DEG) ??
        lowestSunOf(place, start, sunriseMs),
      toMs:
        nextCrossing(place, sunsetMs, night, false, FIRST_LIGHT_DEG) ??
        lowestSunOf(place, sunsetMs, sunsetMs + night),
    };
  }
  const first = nextCrossing(place, start, MS_PER_DAY, true, FIRST_LIGHT_DEG);
  if (first !== null) {
    const last = nextCrossing(place, first, MS_PER_DAY, false, FIRST_LIGHT_DEG);
    return { fromMs: first, toMs: last ?? end };
  }
  const last = nextCrossing(place, start, MS_PER_DAY, false, FIRST_LIGHT_DEG);
  if (last !== null) return { fromMs: start, toMs: last };
  return over(place, start, FIRST_LIGHT_DEG) ? { fromMs: start, toMs: end } : null;
}

/** The span the line runs: sunrise to sunset, the whole day under the midnight sun, or none. */
export function sunSpanOf(light: SunDayLight): { fromMs: number; toMs: number } | null {
  if (light.kind === 'day') return { fromMs: light.sunriseMs, toMs: light.sunsetMs };
  return light.kind === 'midnight_sun' ? { fromMs: light.fromMs, toMs: light.toMs } : null;
}

export const sameCalendarDay = (a: CalendarDay, b: CalendarDay) =>
  a.year === b.year && a.month === b.month && a.day === b.day;

/** The date a day chip stands for; `null` for a chip the site's half of the globe does not have. */
export const sunChipDay = (chips: readonly SunDayChip[], day: SunDay): CalendarDay | null =>
  chips.find((chip) => chip.key === day)?.on ?? null;

export interface SunPathPoint extends SunPosition {
  readonly atMs: number;
}

/** The sun's path from one instant to another, a point each `stepMs`, the last at `toMs`. */
export function sunPathOf(
  place: Coordinate,
  fromMs: number,
  toMs: number,
  stepMs: number,
): SunPathPoint[] {
  const path: SunPathPoint[] = [];
  for (let at = fromMs; at < toMs; at += stepMs) path.push({ atMs: at, ...sunAt(place, at) });
  path.push({ atMs: toMs, ...sunAt(place, toMs) });
  return path;
}

/**
 * The day line's ticks: the instants between `fromMs` and `toMs` when the site's clock reads a
 * whole hour that is a multiple of `everyHours` (2 on a laptop, 3 on a phone).
 */
export function sunDayTicks(
  timeZone: string,
  fromMs: number,
  toMs: number,
  everyHours: number,
): number[] {
  const ticks: number[] = [];
  const offset = zoneOffsetMinutes(timeZone, fromMs) * MS_PER_MINUTE;
  let at = Math.ceil((fromMs + offset) / MS_PER_HOUR) * MS_PER_HOUR - offset;
  for (; at <= toMs; at += MS_PER_HOUR) {
    if (siteClockOf(timeZone, at).minute !== 0) continue;
    if (siteClockOf(timeZone, at).hour % everyHours === 0) ticks.push(at);
  }
  return ticks;
}
