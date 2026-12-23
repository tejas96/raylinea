import type { Coordinate } from '../format/areas';
import {
  type CalendarDay,
  type SunDay,
  type SunDayChip,
  type SunDayLight,
  type SunPathPoint,
  sameCalendarDay,
  siteClockOf,
  siteDayOf,
  sunChipDay,
  sunDayChips,
  sunDayLightOf,
  sunDayTicks,
  sunIsUp,
  sunLineSpanOf,
  sunPathOf,
  sunSpanOf,
} from './site-sun';
import { type SunPick, type SunPicked, sunPickedOf } from './site-sun-pick';
import { type SunPosition, sunAt } from './sun';

/**
 * The time strip: the day picked from its chips and the moment
 * on its day line, sunrise to sunset on the site's own clock; the sun there, its bearing, and the
 * day's path with its hours. The pick is the moment's, never stored.
 */

/** The eight compass points a bearing is named by. */
export const COMPASS_POINTS = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'] as const;
export type CompassPoint = (typeof COMPASS_POINTS)[number];

export interface SunClock {
  readonly hour: number;
  readonly minute: number;
  /** `09:05`: the clock as the market's time format reads it. */
  readonly hhmm: string;
}

/**
 * Where the sun stands, in whole degrees: its bearing with the compass point it is nearest, and
 * its height — a sun on the horizon stands 0° up, never under it.
 */
export interface SunStands {
  readonly azimuthDegrees: number;
  readonly point: CompassPoint;
  readonly upDegrees: number;
}

/**
 * The day line: first light to last light, the handle on it, sunrise and sunset
 * marked on it, and its hour ticks.
 */
export interface SunDayLine {
  readonly fromMs: number;
  readonly toMs: number;
  /** Minutes from first light to the handle, and to last light: the line's value and its end. */
  readonly minutes: number;
  readonly spanMinutes: number;
  readonly at: SunClock;
  /** The line's two ends: first light and last light. */
  readonly first: SunClock;
  readonly last: SunClock;
  /** Sunrise and sunset on the line, as minutes from first light; `null` where the day has none. */
  readonly rise: { readonly minutes: number; readonly at: SunClock } | null;
  readonly set: { readonly minutes: number; readonly at: SunClock } | null;
  /** Each whole hour the line marks, as minutes from sunrise. */
  readonly ticks: readonly { readonly minutes: number; readonly at: SunClock }[];
}

export interface SunBarView {
  readonly chips: readonly SunDayChip[];
  /** The chip that is lit: a chip's day, or `date` for a date of the person's own. */
  readonly day: SunPick['day'];
  readonly date: CalendarDay;
  readonly light: SunDayLight['kind'];
  /** `null` where the sun stays down all day. */
  readonly line: SunDayLine | null;
  /** The sun at the handle; `null` where the sun stays down, or the moment is off the line. */
  readonly sun: SunPosition | null;
  /** The sun at the handle, up or down: the light's after it sets, the sky's colour by its height. */
  readonly trueSun: SunPosition;
  /** Where the sun stands, as its label reads it; `null` with no sun. */
  readonly stands: SunStands | null;
  /** The day's path over the horizon, a point each `PATH_STEP_MS`. */
  readonly path: readonly SunPathPoint[];
  /** The whole hours the path marks, as the line's ticks. */
  readonly hours: readonly (SunPathPoint & { readonly at: SunClock })[];
  /** The other days' paths over the horizon: faint, with no hours, a tap away from being the day. */
  readonly ghosts: readonly SunGhost[];
}

const MS_PER_MINUTE = 60_000;
const PATH_STEP_MS = 10 * MS_PER_MINUTE;
const TURN = 360;

/** The compass point a bearing is nearest. */
export function compassPointOf(azimuthDegrees: number): CompassPoint {
  const slice = TURN / COMPASS_POINTS.length;
  const index = Math.round((((azimuthDegrees % TURN) + TURN) % TURN) / slice);
  return COMPASS_POINTS[index % COMPASS_POINTS.length] as CompassPoint;
}

const pad = (value: number) => String(value).padStart(2, '0');
function clockOf(timeZone: string, atMs: number): SunClock {
  const { hour, minute } = siteClockOf(timeZone, atMs);
  return { hour, minute, hhmm: `${pad(hour)}:${pad(minute)}` };
}
const minutesBetween = (fromMs: number, toMs: number) => (toMs - fromMs) / MS_PER_MINUTE;

/** A day of the bar, worked once for the day: everything but the moment on it. */
export interface SunBarDay {
  readonly chips: readonly SunDayChip[];
  /** The chip that is lit: a chip's day, or `date` for a date of the person's own. */
  readonly day: SunPick['day'];
  readonly date: CalendarDay;
  readonly light: SunDayLight['kind'];
  /** The line's ends and hours; `null` where the sun stays down. */
  readonly span: Omit<SunDayLine, 'minutes' | 'at'> | null;
  readonly path: readonly SunPathPoint[];
  readonly hours: readonly (SunPathPoint & { readonly at: SunClock })[];
  readonly ghosts: readonly SunGhost[];
}

/** Another day's path over the horizon (R15). */
export interface SunGhost {
  readonly day: SunDay;
  readonly path: readonly SunPathPoint[];
}

/**
 * A day's path from its sunrise to its sunset — the sun is up all along it, by the one horizon —
 * a point each `PATH_STEP_MS`; none where the sun stays down.
 */
function upPathOf(place: Coordinate, timeZone: string, on: CalendarDay): SunPathPoint[] {
  const range = sunSpanOf(sunDayLightOf(place, timeZone, on));
  if (range === null) return [];
  return sunPathOf(place, range.fromMs, range.toMs, PATH_STEP_MS);
}

/**
 * Every other chip's day as a ghost path: a day that falls on the picked one's date, or on
 * another ghost's, is drawn once; a day whose sun stays down has none.
 */
function ghostsOf(
  chips: readonly SunDayChip[],
  date: CalendarDay,
  place: Coordinate,
  timeZone: string,
): SunGhost[] {
  const drawn: CalendarDay[] = [date];
  const ghosts: SunGhost[] = [];
  for (const chip of chips) {
    if (drawn.some((on) => sameCalendarDay(on, chip.on))) continue;
    drawn.push(chip.on);
    const path = upPathOf(place, timeZone, chip.on);
    if (path.length > 1) ghosts.push({ day: chip.key, path });
  }
  return ghosts;
}

/**
 * A day of the bar: the chips, the day's sunrise and sunset with the whole hours between, and the
 * sun's path with its hours. It holds for every moment of the day, so a play works it once.
 */
export function sunBarDayOf(
  picked: SunPicked,
  place: Coordinate,
  timeZone: string,
  nowMs: number,
): SunBarDay {
  const chips = sunDayChips(place.latitude, siteDayOf(timeZone, nowMs));
  // A chip's day, or a date of the person's own: the date chip's.
  const day = typeof picked === 'string' ? picked : 'date';
  const date =
    typeof picked === 'string' ? (sunChipDay(chips, picked) ?? siteDayOf(timeZone, nowMs)) : picked;
  const light = sunDayLightOf(place, timeZone, date);
  const range = sunLineSpanOf(place, timeZone, date);
  const sunUp = sunSpanOf(light);
  const ghosts = ghostsOf(chips, date, place, timeZone);
  if (range === null)
    return { chips, day, date, light: light.kind, span: null, path: [], hours: [], ghosts };
  const ticks = sunDayTicks(timeZone, range.fromMs, range.toMs, 1).map((tick) => ({
    minutes: minutesBetween(range.fromMs, tick),
    at: clockOf(timeZone, tick),
  }));
  // The path and its hours are the sun's over the horizon: none under it, in the dawn or the dusk.
  const hours = ticks
    .map((tick) => {
      const atMs = range.fromMs + tick.minutes * MS_PER_MINUTE;
      return { atMs, at: tick.at, ...sunAt(place, atMs) };
    })
    .filter((hour) => sunUp !== null && hour.atMs >= sunUp.fromMs && hour.atMs <= sunUp.toMs);
  const path = sunUp === null ? [] : sunPathOf(place, sunUp.fromMs, sunUp.toMs, PATH_STEP_MS);
  // A sunrise or a sunset the day truly has: the midnight sun's line from midnight has no sunrise.
  const mark = (atMs: number | null) =>
    atMs === null || atMs <= range.fromMs || atMs >= range.toMs
      ? null
      : { minutes: minutesBetween(range.fromMs, atMs), at: clockOf(timeZone, atMs) };
  const span = {
    ...range,
    spanMinutes: minutesBetween(range.fromMs, range.toMs),
    first: clockOf(timeZone, range.fromMs),
    last: clockOf(timeZone, range.toMs),
    rise: mark(sunUp?.fromMs ?? null),
    set: mark(sunUp?.toMs ?? null),
    ticks,
  };
  return { chips, day, date, light: light.kind, span, path, hours, ghosts };
}

/** The bar at a moment of its day: the handle, the clock, the sun and its compass point. */
export function sunBarAt(
  day: SunBarDay,
  atMs: number,
  place: Coordinate,
  timeZone: string,
): SunBarView {
  const { span, ...rest } = day;
  const sun = sunAt(place, atMs);
  // On the line from first to last light; the sun itself only over the one horizon.
  const up =
    span !== null && atMs >= span.fromMs && atMs <= span.toMs && sunIsUp(sun.elevationDegrees);
  const line =
    span === null
      ? null
      : { ...span, minutes: minutesBetween(span.fromMs, atMs), at: clockOf(timeZone, atMs) };
  return {
    ...rest,
    line,
    sun: up ? sun : null,
    trueSun: sun,
    stands: up
      ? {
          azimuthDegrees: Math.round(sun.azimuthDegrees),
          point: compassPointOf(sun.azimuthDegrees),
          upDegrees: Math.max(0, Math.round(sun.elevationDegrees)),
        }
      : null,
  };
}

/** What the bar shows for a pick: its day, at the pick's moment. */
export function sunBarViewOf(
  pick: SunPick,
  place: Coordinate,
  timeZone: string,
  nowMs: number,
): SunBarView {
  const day = sunBarDayOf(sunPickedOf(pick), place, timeZone, nowMs);
  return sunBarAt(day, pick.atMs, place, timeZone);
}
