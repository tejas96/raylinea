import {
  FULL_SUN_HOURS,
  type ModelPoint,
  SUNNY_HOURS,
  type WallHours,
  type WallMetre,
} from '@raylinea/domain';

/** How much sun a place of a wall gets: little, some, or most of the day. */
export type WallTone = 'cool' | 'warm' | 'hot';

/** By the whole hours that are written on it. */
const toneOf = (hours: number): WallTone => {
  const whole = Math.round(hours);
  if (whole <= SUNNY_HOURS) return 'cool';
  return whole <= FULL_SUN_HOURS ? 'warm' : 'hot';
};

/** A stretch of a wall in one colour, from its foot to a person's reach or its own top. */
export interface WallRun {
  readonly key: string;
  readonly tone: WallTone;
  /** Of its sunniest metre: a thing on it never gets more than is written. */
  readonly hours: number;
  /** Its two feet and its two heads. */
  readonly corners: readonly [ModelPoint, ModelPoint, ModelPoint, ModelPoint];
  /** Where its hours are written: on that metre, so a thing put there gets as many. And the way the wall looks. */
  readonly at: ModelPoint;
  readonly out: { readonly east: number; readonly north: number };
}

/** The colour starts off the floor and ends a little over a person's head, off the wall by a hair. */
const FROM_M = 0.15;
const TO_M = 2.7;
const OFF_M = 0.03;
/** Two feet as near as this in height stand on one floor. */
const SAME_FLOOR_M = 0.05;
/** A stretch shorter than this says no hours: its number would hide it. */
const SAYS_M = 2;
/** The hours are written at this share of the stretch's height. */
const SAID_AT = 0.86;
const HALF = 0.5;

/** A thing no further than this from the wall's face hangs on it. */
const HANGS_M = 0.6;

/** Whether a thing hangs on this stretch of the wall. */
export function hangsOn({ corners, out }: WallRun, middle: ModelPoint): boolean {
  const [from, to] = corners;
  const run = { east: to.east - from.east, north: to.north - from.north };
  const at = { east: middle.east - from.east, north: middle.north - from.north };
  const share =
    (at.east * run.east + at.north * run.north) / (run.east * run.east + run.north * run.north);
  const off = at.east * out.east + at.north * out.north;
  return share >= 0 && share <= 1 && Math.abs(off) <= HANGS_M;
}

const joins = (a: WallMetre, b: WallMetre): boolean =>
  toneOf(a.hours) === toneOf(b.hours) && Math.abs(a.floorM - b.floorM) < SAME_FLOOR_M;

/** The stretches of the walls in the colour of their sun. */
export function wallRunsOf(walls: readonly WallHours[]): readonly (WallRun & { said: boolean })[] {
  return walls.flatMap(({ wall, metres }, nth) => {
    const runs: { from: number; to: number; of: WallMetre[] }[] = [];
    for (const [i, metre] of metres.entries()) {
      const last = runs.at(-1);
      const before = last?.of.at(-1);
      if (last !== undefined && before !== undefined && joins(before, metre)) {
        last.to = i + 1;
        last.of.push(metre);
      } else runs.push({ from: i, to: i + 1, of: [metre] });
    }
    const share = wall.lengthM / metres.length;
    const pointAt = (metre: number, up: number): ModelPoint => ({
      east: wall.from.east + wall.along.east * metre * share + wall.out.east * OFF_M,
      north: wall.from.north + wall.along.north * metre * share + wall.out.north * OFF_M,
      up,
    });
    return runs.flatMap(({ from, to, of }) => {
      const [first] = of;
      if (first === undefined) return [];
      const low = first.floorM + FROM_M;
      const high = Math.min(first.floorM + TO_M, ...of.map(({ topM }) => topM));
      if (high <= low) return [];
      const middle = (of.length - 1) * HALF;
      const [sunniest = 0] = [...of.keys()].sort(
        (a, b) =>
          (of[b]?.hours ?? 0) - (of[a]?.hours ?? 0) || Math.abs(a - middle) - Math.abs(b - middle),
      );
      const hours = of[sunniest]?.hours ?? 0;
      const foot = [pointAt(from, low), pointAt(to, low)] as const;
      const head = [pointAt(from, high), pointAt(to, high)] as const;
      return [
        {
          ...{ key: `${nth}:${from}`, tone: toneOf(hours), hours, out: wall.out },
          corners: [...foot, ...head] as const,
          at: pointAt(from + sunniest + HALF, low + (high - low) * SAID_AT),
          said: (to - from) * share >= SAYS_M,
        },
      ];
    });
  });
}
