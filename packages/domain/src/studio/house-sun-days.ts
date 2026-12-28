import type { Coordinate } from '../format/areas';
import {
  SUN_DAY_ENDS,
  SUN_DAY_MONTHS,
  SUN_DAY_OF_MONTH,
  SUN_HOUR_CLOCK,
  SUN_HOURS,
  type SunDayMonth,
  type SunHour,
} from './house-sun-facts';
import type { SunHourAt } from './house-sun-read';
import { siteMidnightMs } from './site-sun';
import { sunAt } from './sun';

/** The six hours that a customer sees of the sun at their house. */

const HOUR_MS = 3_600_000;
const HOURS_PER_DAY = 24;
/** A lower sun lies along the ground: all is in shade, and none of it says a thing. */
const LEAST_SUN_DEG = 2;

/** The three hours of one day, each with sun; `null` for a day that has no three of them. */
function hoursOf(place: Coordinate, timeZone: string, year: number, month: SunDayMonth) {
  const on = { year, month, day: SUN_DAY_OF_MONTH };
  const start = siteMidnightMs(timeZone, on);
  const sunny = Array.from({ length: HOURS_PER_DAY }, (_, clock) => {
    const { azimuthDegrees, elevationDegrees } = sunAt(place, start + clock * HOUR_MS);
    return { clock, azimuthDeg: azimuthDegrees, elevationDeg: elevationDegrees };
  }).filter(({ elevationDeg }) => elevationDeg >= LEAST_SUN_DEG);
  const off = (clock: number, hour: SunHour) => Math.abs(clock - SUN_HOUR_CLOCK[hour]);
  const hours = SUN_HOURS.flatMap((hour) => {
    const [first, ...rest] = sunny;
    if (first === undefined) return [];
    const near = rest.reduce(
      (best, one) => (off(one.clock, hour) < off(best.clock, hour) ? one : best),
      first,
    );
    return [{ hour, ...near }];
  });
  const apart = new Set(hours.map(({ clock }) => clock)).size === SUN_HOURS.length;
  return apart ? hours : null;
}

/** The hours of the longest day and of the shortest one; `null` where one of the days has too little sun. */
export function sunHoursOf(
  place: Coordinate,
  timeZone: string,
  year: number,
): readonly SunHourAt[] | null {
  const [june, december] = SUN_DAY_MONTHS;
  const months = place.latitude >= 0 ? [june, december] : [december, june];
  const days = SUN_DAY_ENDS.map((end, i) => {
    const month = months[i] ?? june;
    const hours = hoursOf(place, timeZone, year, month);
    return hours?.map((hour): SunHourAt => ({ end, month, ...hour }));
  });
  return days.some((day) => day === undefined) ? null : days.flatMap((day) => day ?? []);
}
