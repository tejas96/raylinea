import { siteDayOf, siteMidnightMs, sunDayLightOf, sunSpanOf } from '../studio/site-sun';
import { type SunPosition, sunAt } from '../studio/sun';
import { sunClockOf } from '../studio/sun-clock';
import type { House3dFacts } from './house-3d';

/** The sun of today at a customer's house, as they move it in the 3D: from sunrise to sunset, on the site's own clock. */

const MINUTE_MS = 60_000;
const MINUTES_PER_HOUR = 60;
/** The sun moves by so many minutes at a time. */
export const HOUSE_3D_SUN_STEP_MINUTES = 5;
const STEP_MS = HOUSE_3D_SUN_STEP_MINUTES * MINUTE_MS;
/** It starts here, in the afternoon: the shadows are long enough to see, and the house is still in full light. */
const START_MINUTES = 15.5 * MINUTES_PER_HOUR;

type HousePlace = Pick<House3dFacts, 'place' | 'timeZone'>;

/** The line that the sun is moved along: minutes from its first point. */
export interface House3dSunLine {
  readonly fromMs: number;
  readonly minutes: number;
  readonly startMinutes: number;
}

/** Today's line at the house; `null` on a day when the sun does not rise there. */
export function house3dSunLineOf(
  { place, timeZone }: HousePlace,
  nowMs: number,
): House3dSunLine | null {
  const today = siteDayOf(timeZone, nowMs);
  const span = sunSpanOf(sunDayLightOf(place, timeZone, today));
  if (span === null) return null;
  // Whole steps of the clock, all with the sun up.
  const fromMs = Math.ceil(span.fromMs / STEP_MS) * STEP_MS;
  const minutes = (Math.floor(span.toMs / STEP_MS) * STEP_MS - fromMs) / MINUTE_MS;
  if (minutes <= 0) return null;
  const start = (siteMidnightMs(timeZone, today) - fromMs) / MINUTE_MS + START_MINUTES;
  return { fromMs, minutes, startMinutes: Math.min(minutes, Math.max(0, start)) };
}

const HALF_TURN_DEG = 180;
/** So high, and so far to one side of who looks: the shadows are seen, and the side that is looked at is lit. */
const STILL_SUN = { asideDeg: 40, elevationDegrees: 45 } as const;

/** The light of a house where today has no sun: one that stands still, on the side that is looked at first. */
export const house3dStillSunOf = ({ turn }: Pick<House3dFacts, 'turn'>): SunPosition => ({
  azimuthDegrees: HALF_TURN_DEG - (turn * HALF_TURN_DEG) / Math.PI - STILL_SUN.asideDeg,
  elevationDegrees: STILL_SUN.elevationDegrees,
});

/** Where the sun stands at a point of the line, and what the site's clock reads then. */
export function house3dSunAt(
  { place, timeZone }: HousePlace,
  line: House3dSunLine,
  minutes: number,
): { readonly sun: SunPosition; readonly hhmm: string } {
  const atMs = line.fromMs + minutes * MINUTE_MS;
  return { sun: sunAt(place, atMs), hhmm: sunClockOf(timeZone, atMs).hhmm };
}
