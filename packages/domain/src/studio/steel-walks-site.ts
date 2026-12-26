import { boxShared, type GroundPoint, ringBox } from './ground';
import type { RoofMaterial, RoofShape } from './roof-material';
import { distanceToSegment, pointInside, segmentsCross } from './roof-shape';
import type { ObjectKind } from './site-objects';

/**
 * The roofs as a walkway meets them: what a person walks on, what keeps them off,
 * where they come up and what stops a fall. The studio builds it once from the design; every walkway
 * rule reads only this, so each can be worked out on a phone.
 */

export interface WalkRoof {
  readonly id: string;
  /** Its outline, seen from above. */
  readonly ring: readonly GroundPoint[];
  /**
   * The stretches of its edge open to the sky, each with the height of the wall there over the floor, 0
   * with none: a stretch where a roof as high or higher stands is no edge to fall from.
   */
  readonly edges: readonly {
    readonly from: GroundPoint;
    readonly to: GroundPoint;
    readonly wallM: number;
  }[];
  /** For each side: how far its wall's inner face stands in from the outline. */
  readonly wallIn: readonly number[];
  readonly material: RoofMaterial;
  readonly shape: RoofShape;
  readonly slopeDeg: number;
  /** Its floor over the ground: the fall past an open edge. */
  readonly upM: number;
  /** Places that break under a foot: parts a person drew, and the skylights. */
  readonly fragile: readonly (readonly GroundPoint[])[];
  /** The windy strip along its edges, m; 0 where the market's code names none. */
  readonly stripM: number;
}

/** A table of panels, seen from above: its low edge from corner 0 to 3, its high edge from 1 to 2. */
export interface WalkRow {
  readonly id: string;
  /** As people count it: 1 for the first row. */
  readonly number: number;
  readonly on: string;
  readonly ring: readonly GroundPoint[];
  /** Its low and high edges over the floor. */
  readonly lowM: number;
  readonly topM: number;
  /** A frame people walk under, or one whose low edge stands past the market's tall height. */
  readonly tall: boolean;
  /** Each panel's four corners. */
  readonly panels: readonly (readonly GroundPoint[])[];
}

/** What stands on a roof that a walkway keeps off: a tank, a hatch, a vent, a lightning rod. */
export interface WalkThing {
  readonly on: string;
  readonly ring: readonly GroundPoint[];
  readonly is?: WalkThingIs;
}

/** What a thing is, where a walkway names it; a place kept free has no name. */
export type WalkThingIs =
  /** A lightning rod: its number among the design's rods, `null` for the only one. */
  | { readonly by: 'rod'; readonly rod: number | null }
  /** A thing of the Objects step: its kind, the ground it stands solid on, and its top over the floor. */
  | {
      readonly by: 'object';
      readonly kind: ObjectKind;
      readonly solid: readonly GroundPoint[];
      readonly topM: number;
    };

/** A place people come up: the roof's door, or one a person marked in the Panels step. */
export interface WalkUp {
  readonly on: string;
  readonly at: GroundPoint;
  readonly door: boolean;
}

/** A leg of the steel a raised walkway may hang its brackets on. */
export interface WalkLeg {
  readonly on: string;
  readonly at: GroundPoint;
  readonly topM: number;
}

/** The Panels step's own rails and lifelines: a walkway beside one uses it. */
export interface WalkGuard {
  readonly id: string;
  readonly on: string;
  readonly kind: 'rail' | 'lifeline';
  readonly from: GroundPoint;
  readonly to: GroundPoint;
}

/** What says how a site's walkways are offered: its roofs, and the roof and height of each row. */
export interface WalkLookSite {
  readonly roofs: readonly Pick<WalkRoof, 'id' | 'material' | 'slopeDeg'>[];
  readonly rows: readonly Pick<WalkRow, 'on' | 'tall'>[];
}

export interface WalkSite {
  readonly roofs: readonly WalkRoof[];
  readonly rows: readonly WalkRow[];
  readonly things: readonly WalkThing[];
  readonly ups: readonly WalkUp[];
  readonly legs: readonly WalkLeg[];
  readonly guards: readonly WalkGuard[];
}

/** A place a person stands: a walkway's middle line and half its width. */
export interface WalkStand {
  readonly on: string;
  readonly line: readonly GroundPoint[];
  readonly halfM: number;
}

/** A walkway this near a way up, or another walkway, reaches it. */
export const WALK_MEETS_M = 1;

/** A way across the ground, east and north, of length 1. */
export interface Way {
  readonly east: number;
  readonly north: number;
}

export const minus = (a: GroundPoint, b: GroundPoint): Way => ({
  east: a.east - b.east,
  north: a.north - b.north,
});
export const apart = (a: GroundPoint, b: GroundPoint): number =>
  Math.hypot(a.east - b.east, a.north - b.north);
export const dot = (a: Way, b: Way): number => a.east * b.east + a.north * b.north;
export const unit = (way: Way): Way => {
  const length = Math.hypot(way.east, way.north) || 1;
  return { east: way.east / length, north: way.north / length };
};
export const moved = (at: GroundPoint, way: Way, by: number): GroundPoint => ({
  east: at.east + way.east * by,
  north: at.north + way.north * by,
});
/** A quarter turn to the right of a way, seen from above. */
export const rightOf = (way: Way): Way => ({ east: way.north, north: -way.east });

/** A line's length, along each of its stretches. */
export const lengthOf = (line: readonly GroundPoint[]): number =>
  line.reduce((sum, at, i) => (i === 0 ? 0 : sum + apart(line[i - 1] as GroundPoint, at)), 0);

/** The point `metres` along a line, and the way its stretch runs there. */
export function alongOf(
  line: readonly GroundPoint[],
  metres: number,
): { readonly at: GroundPoint; readonly way: Way } {
  let left = Math.max(0, metres);
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1] as GroundPoint;
    const b = line[i] as GroundPoint;
    const long = apart(a, b);
    const way = unit(minus(b, a));
    if (left <= long || i === line.length - 1)
      return { at: moved(a, way, Math.min(left, long)), way };
    left -= long;
  }
  const only = line[0] ?? { east: 0, north: 0 };
  return { at: only, way: { east: 1, north: 0 } };
}

/** The nearest point of a line to `at`: how far, and how far along the line it lies. */
export function nearestOn(
  line: readonly GroundPoint[],
  at: GroundPoint,
): { readonly at: GroundPoint; readonly m: number; readonly off: number } {
  let best = { at: line[0] ?? at, m: 0, off: Number.POSITIVE_INFINITY };
  let walked = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1] as GroundPoint;
    const b = line[i] as GroundPoint;
    const long = apart(a, b);
    const way = unit(minus(b, a));
    const t = Math.min(long, Math.max(0, dot(minus(at, a), way)));
    const foot = moved(a, way, t);
    const off = apart(foot, at);
    if (off < best.off) best = { at: foot, m: walked + t, off };
    walked += long;
  }
  return best;
}

/** How far a point stands from a ring's nearest side; 0 inside it. */
export function offRing(at: GroundPoint, ring: readonly GroundPoint[]): number {
  if (pointInside(at, ring)) return 0;
  return sidesOf(ring).reduce(
    (least, [a, b]) => Math.min(least, distanceToSegment(at, a, b)),
    Number.POSITIVE_INFINITY,
  );
}

/** What stands within `reachM` of the box round `points`: nothing else comes that near any point in it. */
export function nearOf<Item extends { readonly ring: readonly GroundPoint[] }>(
  items: readonly Item[],
  points: readonly GroundPoint[],
  reachM: number,
): Item[] {
  const box = ringBox(points, reachM);
  return items.filter((item) => boxShared(box, ringBox(item.ring)) !== null);
}

/** How near two stretches that do not cross pass each other. */
export const stretchesApart = (
  a: GroundPoint,
  b: GroundPoint,
  c: GroundPoint,
  d: GroundPoint,
): number =>
  Math.min(
    distanceToSegment(a, c, d),
    distanceToSegment(b, c, d),
    distanceToSegment(c, a, b),
    distanceToSegment(d, a, b),
  );

/** How far the stretch from `a` to `b` passes from a ring's nearest side; 0 where it enters the ring. */
export function stretchOffRing(
  a: GroundPoint,
  b: GroundPoint,
  ring: readonly GroundPoint[],
): number {
  const sides = sidesOf(ring);
  if (pointInside(a, ring) || sides.some(([c, d]) => segmentsCross(a, b, c, d))) return 0;
  return sides.reduce(
    (least, [c, d]) => Math.min(least, stretchesApart(a, b, c, d)),
    Number.POSITIVE_INFINITY,
  );
}

/** Whether a walkway runs into what covers this ring of its roof. */
export const walkRunsInto = (
  walk: { readonly line: readonly GroundPoint[]; readonly widthM: { readonly metres: number } },
  ring: readonly GroundPoint[],
): boolean =>
  walk.line.some((to, i) => {
    const from = walk.line[i - 1];
    return from !== undefined && stretchOffRing(from, to, ring) < walk.widthM.metres / 2;
  });

/** A ring's sides, each from its corner to the next. */
export const sidesOf = (
  ring: readonly GroundPoint[],
): readonly (readonly [GroundPoint, GroundPoint])[] =>
  ring.map((a, i) => [a, ring[(i + 1) % ring.length] as GroundPoint] as const);

/** Points along a line every `stepM`, its ends among them. */
export function samplesOf(line: readonly GroundPoint[], stepM: number): GroundPoint[] {
  const long = lengthOf(line);
  const count = Math.max(1, Math.ceil(long / stepM));
  return Array.from({ length: count + 1 }, (_, i) => alongOf(line, (long * i) / count).at);
}
