import type { Coordinate } from '../format/areas';
import { type Eye, shadeStretchesBy } from './site-skyline';
import {
  type CalendarDay,
  type SunPathPoint,
  siteClockOf,
  siteDayOf,
  siteMidnightMs,
  sunDayLightOf,
  sunLineSpanOf,
  sunPathOf,
  sunSpanOf,
} from './site-sun';
import type { SunClock } from './site-sun-bar';
import type { SunBlockers } from './site-sun-blockers';
import { SUN_CHART_DAYS, type SunChart, type SunChartDay, type SunShade } from './site-sun-shown';
import { seenFrom } from './site-sunlight';

/**
 * The sun chart: the skyline a roof sees from its eye on the one
 * shade model — the neighbours, the trees, the drawn roofs and the roof's own parts, with the far
 * hills from PVGIS laid under it — and three days' sun over it, all round the compass, with the
 * times the sun is behind the skyline: the roof's shade, in the site's clock.
 */

const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;
const STEP_MS = 5 * MS_PER_MINUTE;
const JUNE = 6;
const MARCH = 3;
const DECEMBER = 12;
const SOLSTICE_DAY = 21;
const EQUINOX_DAY = 20;

const pad = (value: number) => String(value).padStart(2, '0');
function clockOf(timeZone: string, atMs: number): SunClock {
  const { hour, minute } = siteClockOf(timeZone, atMs);
  return { hour, minute, hhmm: `${pad(hour)}:${pad(minute)}` };
}

function dayOf(key: SunChartDay, year: number): CalendarDay {
  if (key === 'june') return { year, month: JUNE, day: SOLSTICE_DAY };
  if (key === 'march') return { year, month: MARCH, day: EQUINOX_DAY };
  return { year, month: DECEMBER, day: SOLSTICE_DAY };
}

/**
 * A day's shade by any test of a moment of its sun — a whole roof's, read by its eyes: the
 * stretches of the day's own line — its sunrise to the sunset after it, past midnight where it sets
 * so late — for which `shaded` holds, a sample each 5 minutes of the site's clock, as clock times and
 * as shares of the line. A stretch that begins at the day's first sun, or is still in shade at its
 * last, runs to the line's own end: the sun rose, or set, behind the skyline. Two stretches with
 * one sample of sun between them are one: a 5-minute gap is the sampling's own grain, never a
 * shade to read apart. None on a day with no line.
 */
export function sunDayShadeBy(input: {
  readonly place: Coordinate;
  readonly timeZone: string;
  readonly on: CalendarDay;
  readonly shaded: (point: SunPathPoint) => boolean;
}): SunShade[] {
  const { place, timeZone, on, shaded } = input;
  // The sun's day, and the line it is drawn on (first to last light): shares are the line's.
  const sunDay = sunSpanOf(sunDayLightOf(place, timeZone, on));
  const line = sunLineSpanOf(place, timeZone, on);
  if (sunDay === null || line === null) return [];
  // The clock's 5-minute marks that lie on the line, counted from the day's midnight.
  const midnight = siteMidnightMs(timeZone, on);
  const first = midnight + Math.ceil((sunDay.fromMs - midnight) / STEP_MS) * STEP_MS;
  const last = midnight + Math.floor((sunDay.toMs - midnight) / STEP_MS) * STEP_MS;
  if (last < first) return [];
  const up = sunPathOf(place, first, last, STEP_MS).filter((point) => point.elevationDegrees > 0);
  const sunrise = up[0];
  const sunset = up[up.length - 1];
  if (sunrise === undefined || sunset === undefined) return [];
  const setsInShade = shaded(sunset);
  const share = (atMs: number) =>
    Math.min(1, Math.max(0, (atMs - line.fromMs) / (line.toMs - line.fromMs)));
  return (
    joinedOverOneSample(shadeStretchesBy(up, shaded))
      // Shade at the day's last moment alone has no length: it is no stretch to say.
      .filter((stretch) => stretch.toMs > stretch.fromMs)
      .map((stretch) => ({
        from: clockOf(timeZone, stretch.fromMs),
        to: clockOf(timeZone, stretch.toMs),
        // A stretch from sunrise or to sunset reaches the sun's own crossing on the line.
        fromShare: share(stretch.fromMs === sunrise.atMs ? sunDay.fromMs : stretch.fromMs),
        toShare: share(setsInShade && stretch.toMs === sunset.atMs ? sunDay.toMs : stretch.toMs),
      }))
  );
}

/** Stretches whose gap is one sample of sun, joined: a stretch ends at its first sunny sample. */
function joinedOverOneSample(
  stretches: readonly { fromMs: number; toMs: number }[],
): { fromMs: number; toMs: number }[] {
  const joined: { fromMs: number; toMs: number }[] = [];
  for (const stretch of stretches) {
    const last = joined[joined.length - 1];
    if (last !== undefined && stretch.fromMs - last.toMs <= STEP_MS) last.toMs = stretch.toMs;
    else joined.push({ ...stretch });
  }
  return joined;
}

/**
 * The chart from an eye over a roof (`chartEyeOf`) on the site's shade model, in the year of
 * `nowMs` on the site's clock.
 */
export function sunChartOf(input: {
  readonly blockers: SunBlockers;
  readonly eye: Eye;
  readonly place: Coordinate;
  readonly timeZone: string;
  readonly nowMs: number;
}): SunChart {
  const { blockers, place, timeZone } = input;
  const skyline = seenFrom(blockers, input.eye);
  const { year } = siteDayOf(timeZone, input.nowMs);
  const days = SUN_CHART_DAYS.map((key) => {
    const on = dayOf(key, year);
    const start = siteMidnightMs(timeZone, on);
    const path = sunPathOf(place, start, start + MS_PER_DAY, STEP_MS);
    const curve = path
      .filter((point) => point.elevationDegrees > 0)
      .map(({ atMs, azimuthDegrees, elevationDegrees }) => ({
        azimuthDegrees,
        elevationDegrees,
        onHour: siteClockOf(timeZone, atMs).minute === 0,
      }));
    return { key, on, curve };
  });
  return { skyline, far: blockers.far, days };
}
