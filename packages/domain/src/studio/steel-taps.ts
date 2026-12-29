import type { GroundPoint } from './ground';
import { nearestOnSegment } from './roof-shape';

/**
 * What a tap on the roof marks in the Structure step, one kind at a time: a line of
 * screws (`R13`), the beams below (`R09`, `R12`), two ribs, a lap or a rib (`R15`), and the drains,
 * slab joints and where the house below ends (`E32`). The floor of the roof tapped keeps each, as a
 * person said it; the steel maker reads it there. The tape's own start (`P04`) is the leg plan's two
 * taps, snapped by the same rule.
 */
export const STEEL_TAPS = [
  'screws',
  'beams',
  'ribs',
  'lap',
  'rib',
  'drains',
  'joints',
  'ends',
] as const;
export type SteelTap = (typeof STEEL_TAPS)[number];

/** What a tap is snapped to before it is kept: what stands at the roof's edge snaps there. */
type TapSnap = 'corners' | 'edges' | 'none';

/**
 * How each kind of tap is kept: what it snaps to, how many taps make one mark (a slab joint or a
 * house's end is a line of two), and whether the next tap pairs with the last (a beam and the one
 * beside it, a rib and its neighbour, a line's ends).
 */
const TAP_RULES: Readonly<
  Record<SteelTap, { readonly snap: TapSnap; readonly each: 1 | 2; readonly paired: boolean }>
> = {
  // A line inside the roof (a purlin, a beam, a rib, a lap) stands where the finger put it.
  screws: { snap: 'none', each: 1, paired: false },
  beams: { snap: 'none', each: 1, paired: true },
  ribs: { snap: 'none', each: 1, paired: true },
  lap: { snap: 'none', each: 1, paired: false },
  rib: { snap: 'none', each: 1, paired: false },
  // A drain sits at the parapet, a slab joint and the house's end run from edge to edge.
  drains: { snap: 'edges', each: 1, paired: false },
  joints: { snap: 'edges', each: 2, paired: true },
  ends: { snap: 'edges', each: 2, paired: true },
};
/** The tape starts at a corner where one is near. */
const START_SNAP: TapSnap = 'corners';
/** A corner this near takes a tap that snaps to corners; an edge this near, one that snaps to edges. */
const CORNER_REACH_M = 0.5;
const EDGE_REACH_M = 0.3;

/** The first tap of a line waits for its second: it is shown, and nothing is kept yet. */
export const steelTapWaits = (tap: SteelTap, taps: number): boolean =>
  TAP_RULES[tap].each === 2 && taps % 2 === 1;

/** The next tap pairs with the last: it gives the spacing, or ends the line. */
export const steelTapSecond = (tap: SteelTap, taps: number): boolean =>
  TAP_RULES[tap].paired && taps % 2 === 1;

/** The newest tap and the one before it, where the newest pairs with it; else `null`. */
export function steelTapPair(
  tap: SteelTap,
  taps: readonly GroundPoint[],
): readonly [GroundPoint, GroundPoint] | null {
  const [a, b] = taps.slice(-2);
  return steelTapSecond(tap, taps.length - 1) && a !== undefined && b !== undefined ? [a, b] : null;
}

/**
 * Why a tap kept nothing: two taps too near or too far apart to be neighbours, or a roof that already
 * keeps the most marks of the kind a floor takes.
 */
export type SteelTapRefusal =
  | { readonly why: 'apart' }
  | { readonly why: 'most'; readonly most: number };

const far = (a: GroundPoint, b: GroundPoint) => Math.hypot(a.east - b.east, a.north - b.north);

/**
 * A tap on a roof whose outline is `corners`, snapped as its kind asks: to the nearest corner within reach, else
 * to the nearest edge within reach; else where it fell.
 */
export function steelTapSnapped(
  tap: SteelTap | 'start',
  corners: readonly GroundPoint[],
  at: GroundPoint,
): GroundPoint {
  const snap = tap === 'start' ? START_SNAP : TAP_RULES[tap].snap;
  if (snap === 'none' || corners.length < 2) return at;
  if (snap === 'corners') {
    const corner = corners.reduce((best, one) => (far(one, at) < far(best, at) ? one : best));
    if (far(corner, at) <= CORNER_REACH_M) return corner;
  }
  const edge = outlineNearest(corners, at);
  return far(edge, at) <= EDGE_REACH_M ? edge : at;
}

/** The point of each edge of an outline nearest a point, the nearest edge first. */
const edgesNear = (corners: readonly GroundPoint[], at: GroundPoint) =>
  corners
    .map((from, i) => {
      const to = corners[(i + 1) % corners.length] as GroundPoint;
      const on = nearestOnSegment(at, from, to);
      const long = far(from, to) || 1;
      const way = { east: (to.east - from.east) / long, north: (to.north - from.north) / long };
      return { on, way, off: far(on, at) };
    })
    .sort((a, b) => a.off - b.off);

/** The point of a roof's outline nearest a point: on the edge nearest it. */
export const outlineNearest = (corners: readonly GroundPoint[], at: GroundPoint): GroundPoint =>
  edgesNear(corners, at)[0]?.on ?? at;

/** Two edges that turn less than this from each other are of one side. */
const ONE_SIDE = Math.cos(Math.PI / 9);
const SAME_PLACE_M = 0.01;

/** Where the two strips of an LA go over the edge: the nearest place, and the nearest one on another side. */
export function outlineTwoWays(
  corners: readonly GroundPoint[],
  at: GroundPoint,
): readonly GroundPoint[] {
  const [first, ...others] = edgesNear(corners, at);
  if (first === undefined) return [];
  // The nearest place of two edges that turn inward is the corner between them.
  const second = others.find(
    ({ on, way }) =>
      far(on, first.on) > SAME_PLACE_M &&
      way.east * first.way.east + way.north * first.way.north < ONE_SIDE,
  );
  return second === undefined ? [first.on] : [first.on, second.on];
}
