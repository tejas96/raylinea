import type { WeatherFact } from '@raylinea/contracts';
import {
  type CoastLevel,
  type Coordinate,
  distanceToLinesKm,
  WEATHER_CYCLONE_KT,
  WEATHER_CYCLONE_REACH_KM,
  WEATHER_CYCLONES_SINCE_YEAR,
  WEATHER_SEA_REACH_KM,
} from '@raylinea/domain';
import {
  cellsRound,
  coarseRing,
  coastToleranceM,
  decodeLine,
  reachPastRings,
  ringsCovering,
} from './weather-cells';
import { dayOf, knotsToMs, toTenth } from './weather-source';

/*
 * What our own weather tables say near the EXACT pin: the cyclones that passed, and how
 * far the sea is. Read at every view, so a storm added to the table shows at the next one.
 */

const CYCLONES_SHOWN = 20;

/** One kept point of a cyclone's track. */
export interface StormAt {
  readonly stormId: string;
  readonly name: string | null;
  readonly at: Date;
  readonly latitude: number;
  readonly longitude: number;
  readonly windKt: number | null;
  readonly agency: string | null;
}

/** The first moment a view names cyclones from. */
export const cyclonesSince = () => new Date(Date.UTC(WEATHER_CYCLONES_SINCE_YEAR, 0, 1));

/**
 * How far round the pin a view reads tracks: past the cyclones' own reach, so a segment that passes
 * near has both its ends read, though its points lie up to six hours apart.
 */
const TRACK_READ_KM = 2 * WEATHER_CYCLONE_REACH_KM;

/** The storm table's cells a view reads round the pin. */
export const stormCellsRound = (pin: Coordinate) => cellsRound(pin, TRACK_READ_KM, 'storm');

type Cyclones = NonNullable<Extract<WeatherFact, { key: 'cyclones' }>['value']>;

/** The stronger end of a track's segment: the storm as it passed. */
const strongerOf = (a: StormAt, b: StormAt) => ((b.windKt ?? -1) > (a.windKt ?? -1) ? b : a);

/** Two points farther apart in time are not joined: the storm left the cells read, then came back. */
const SEGMENT_MS = 21_600_000;

const atCycloneStrength = (point: StormAt) =>
  point.windKt !== null && point.windKt >= WEATHER_CYCLONE_KT;

/**
 * Where one storm's track came nearest the pin at cyclone strength: the nearest stretch between two
 * of its points whose stronger end was a cyclone, with that end. Where the track read reached
 * cyclone strength, a stretch with no wind recorded at either end counts too, as not known there;
 * a weaker stretch never does, so a storm's weak remnant passing close leaves its strong pass
 * farther off. `null` where the track read never reached cyclone strength.
 */
function nearestPass(pin: Coordinate, track: readonly StormAt[]) {
  const stretches = track.map((point, at) => {
    const before = track[at - 1];
    const previous =
      before !== undefined && point.at.getTime() - before.at.getTime() <= SEGMENT_MS
        ? before
        : point;
    const km = distanceToLinesKm(pin, [[previous, point]]) ?? Number.POSITIVE_INFINITY;
    return { km, point: strongerOf(previous, point) };
  });
  if (!stretches.some(({ point }) => atCycloneStrength(point))) return null;
  let best: (typeof stretches)[number] | null = null;
  for (const stretch of stretches) {
    const counts = stretch.point.windKt === null || atCycloneStrength(stretch.point);
    if (counts && (best === null || stretch.km < best.km)) best = stretch;
  }
  return best;
}

/**
 * Each cyclone whose track passed within reach at cyclone strength, where it came nearest, nearest
 * first; the wind is the agency's at the stronger end of that stretch, `null` where none is recorded.
 */
export function cyclonesNear(pin: Coordinate, points: readonly StormAt[]): Cyclones {
  const tracks = new Map<string, StormAt[]>();
  for (const point of points)
    tracks.set(point.stormId, [...(tracks.get(point.stormId) ?? []), point]);
  const passes = [...tracks.values()].flatMap((track) => {
    const pass = nearestPass(
      pin,
      [...track].sort((a, b) => a.at.getTime() - b.at.getTime()),
    );
    return pass !== null && pass.km <= WEATHER_CYCLONE_REACH_KM ? [pass] : [];
  });
  return passes
    .sort((a, b) => a.km - b.km)
    .slice(0, CYCLONES_SHOWN)
    .map(({ point, km }) => ({
      name: point.name,
      day: dayOf(point.at),
      km: toTenth(km),
      ms: point.windKt === null ? null : toTenth(knotsToMs(point.windKt)),
      agency: point.windKt === null ? null : point.agency,
    }));
}

/** The coast's lines in some cells of one level, encoded as `coastline` keeps them. */
export type CoastLinesIn = (
  level: CoastLevel,
  cells: readonly number[],
) => Promise<readonly string[]>;

/** Within this of the coarse coast, the fine one gives the true number. */
const FINE_WITHIN_KM = 30;
const METRES_A_KM = 1000;
/**
 * The coarse coast may stand its tolerance off the true one either way: the fine one is read twice
 * that past it.
 */
const COARSE_SLACK_KM = (2 * coastToleranceM('coarse')) / METRES_A_KM;

const nearestIn = (pin: Coordinate, lines: readonly string[]) =>
  distanceToLinesKm(pin, lines.map(decodeLine)) ?? Number.POSITIVE_INFINITY;

/**
 * How far the sea is: the coarse coast read ring by ring round the pin, on while the next ring could
 * hold a nearer line, never past the rings that hold the whole search box — anything beyond them is
 * farther than the search's reach — and the fine coast read where the nearest is close enough to
 * matter.
 */
export async function seaFrom(
  pin: Coordinate,
  linesIn: CoastLinesIn,
): Promise<{ km: number } | { moreThanKm: number }> {
  const lastRing = ringsCovering(pin, WEATHER_SEA_REACH_KM);
  let best = Number.POSITIVE_INFINITY;
  for (let ring = 0; ring <= lastRing; ring += 1) {
    best = Math.min(best, nearestIn(pin, await linesIn('coarse', coarseRing(pin, ring))));
    const beyond = reachPastRings(pin, ring);
    if (best <= beyond) break;
    if (beyond >= WEATHER_SEA_REACH_KM) return { moreThanKm: WEATHER_SEA_REACH_KM };
  }
  if (best > WEATHER_SEA_REACH_KM) return { moreThanKm: WEATHER_SEA_REACH_KM };
  if (best > FINE_WITHIN_KM) return { km: toTenth(best) };
  const fineCells = cellsRound(pin, best + COARSE_SLACK_KM, 'fine');
  const fine = nearestIn(pin, await linesIn('fine', fineCells));
  // The fine coast is the true one; the coarse may stand its tolerance off it either way.
  return { km: toTenth(Number.isFinite(fine) ? fine : best) };
}
