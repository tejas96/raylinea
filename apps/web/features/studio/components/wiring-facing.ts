import type { StudioScreen } from '@raylinea/data/react';
import type { GroundPoint } from '@raylinea/domain';
import { MathUtils } from 'three';
import type { Facing } from './camera-poses';

/** From which side the Wiring step looks at the house (`T-M05-006`). */

const RADIANS = MathUtils.DEG2RAD;
/** From before a wall, and from the side of the house an inverter stands at: how far to its side, how far down. */
const LOOK = {
  near: { asideDeg: 14, tiltDeg: 76 },
  house: { asideDeg: 42, tiltDeg: 48 },
  move: { asideDeg: 24, tiltDeg: 58 },
  roof: { asideDeg: 0, tiltDeg: 42 },
} as const;
/** Panels lean more to one side than to another from this on: about 5 degrees of tilt. */
const LEANS = 0.1;
/** A saved meter hangs about this high. */
const METER_UP_M = 1.5;
/** A wall this near to a thing is the one it hangs on. */
const ON_WALL_M = 0.1;
/** From before a face that looks `faceDeg`, a little to its side; `side` -1 is its other side. */
export const before = (faceDeg: number, look: keyof typeof LOOK, side: 1 | -1 = 1): Facing => ({
  turn: Math.PI - (faceDeg - side * LOOK[look].asideDeg) * RADIANS,
  tilt: LOOK[look].tiltDeg * RADIANS,
});

/** The roofs seen from above, from the side the person looks from. */
export const overRoofs: Facing = { turn: null, tilt: LOOK.roof.tiltDeg * RADIANS };

/** Where a thing hangs, and the bearing it looks to. */
interface Faced extends GroundPoint {
  readonly up: number;
  readonly faceDeg: number;
}

/**
 * The thing in hand, or the first inverter; `null` with none. With small inverters alone the meter: a saved
 * one is read off the design, for it is drawn only with the cables, after the house has been framed.
 */
function facedOf({ wiringDrawn: { boxes, things }, document }: StudioScreen): Faced | null {
  const at =
    [...boxes, ...things].find(({ picked }) => picked) ??
    boxes[0] ??
    things.find(({ thing }) => thing.of === 'meter');
  const meter = document?.wiring?.meter;
  if (at === undefined && meter !== undefined) {
    return meter.on === 'inside' ? null : { ...meter.at, up: METER_UP_M, faceDeg: meter.faceDeg };
  }
  // A house with no meter: its battery.
  const seen = at ?? things[0];
  if (seen === undefined || seen.pose.inside) return null;
  return { ...seen.pose.middle, faceDeg: seen.pose.faceDeg };
}

/** The bearing of that thing. */
export const faceOf = (studio: StudioScreen): number | null => facedOf(studio)?.faceDeg ?? null;

/** Whether the house itself stands between a thing and a person who looks from this side: it hangs in a notch. */
function isHidden({ shown, scene }: StudioScreen, at: Faced, { turn, tilt }: Facing): boolean {
  if (turn === null) return false;
  // One metre towards the person, and how much higher their look passes there.
  const [east, north, rise] = [Math.sin(turn), -Math.cos(turn), 1 / Math.tan(tilt)];
  return (shown?.roofs ?? []).some(({ corners }, roof) =>
    corners.some((from, i) => {
      const to = corners[(i + 1) % corners.length] ?? from;
      const [wide, long] = [to.east - from.east, to.north - from.north];
      const [x, y] = [from.east - at.east, from.north - at.north];
      const across = east * long - north * wide;
      const far = (x * long - y * wide) / across;
      const along = (x * north - y * east) / across;
      if (!(far > ON_WALL_M && along >= 0 && along <= 1)) return false;
      return at.up + far * rise < (scene.levels[roof]?.topM ?? 0);
    }),
  );
}

/** Whether the house hides what it was framed for from a person who looks from this side. */
export function hidesIts(studio: StudioScreen, facing: Facing): boolean {
  const at = facedOf(studio);
  return at !== null && isHidden(studio, at, facing);
}

/** How wide the roofs stand on the screen, looked at with this turn. */
function acrossOf(studio: StudioScreen, turn: number): number {
  const corners = studio.shown?.roofs.flatMap((roof) => roof.corners) ?? [];
  const across = corners.map(({ east, north }) => east * Math.cos(turn) + north * Math.sin(turn));
  return across.length === 0 ? 0 : Math.max(...across) - Math.min(...across);
}

/** How far the panels lean to a person who looks with this turn: 0 for flat ones, and for tents. */
function leanOf({ panelsDrawn }: StudioScreen, turn: number): number {
  let [lean, count] = [0, 0];
  for (const { model } of panelsDrawn.rows) {
    for (const { side } of model.panels) {
      const out = model.sides[side]?.normal;
      if (out === undefined) continue;
      // The person stands opposite to the way they look.
      lean += out.east * Math.sin(turn) - out.north * Math.cos(turn);
      count += 1;
    }
  }
  return count === 0 ? 0 : lean / count;
}

/**
 * From the corner beside the inverter, so its wall and the panels show in one look: of the wall's two
 * corners, the one the inverter is seen from, then the one the panels lean to, for from the other they are
 * thin lines. Where they lean to none, the one that lays the roofs' long side across a wide window, and up a
 * phone's.
 */
export function houseFacing(studio: StudioScreen): Facing | null {
  const at = facedOf(studio);
  if (at === null) return null;
  const [one, other] = [before(at.faceDeg, 'house', 1), before(at.faceDeg, 'house', -1)];
  const [hidden, otherHidden] = [isHidden(studio, at, one), isHidden(studio, at, other)];
  if (hidden !== otherHidden) return hidden ? other : one;
  const leans = leanOf(studio, one.turn ?? 0) - leanOf(studio, other.turn ?? 0);
  if (Math.abs(leans) > LEANS) {
    return leans > 0 ? one : other;
  }
  const wider = acrossOf(studio, one.turn ?? 0) - acrossOf(studio, other.turn ?? 0);
  const wide = window.innerWidth > window.innerHeight;
  return wider >= 0 === wide ? one : other;
}
