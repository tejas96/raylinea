import type { GroundPoint } from './ground';
import {
  type RoadCamera,
  type RoadScreenPoint,
  roadGroundOf,
  roadNearClipped,
  roadScreenOf,
} from './road-camera';
import type { ModelPoint } from './roof-scene';

/**
 * What the road view draws of the design on a street photo (part i; board frames 8
 * and 18): each roof's top edge, on the sides that face the camera — an edge on the far side would
 * be drawn across the house's own wall — and the two grips of the one edge a person drags to line
 * the house up.
 */

/** One straight piece of a roof's top edge, at the roof's own height. */
export interface RoadEdge {
  readonly from: ModelPoint;
  readonly to: ModelPoint;
}

/** A piece of an edge as the photo shows it. */
export interface RoadEdgeLine {
  readonly a: RoadScreenPoint;
  readonly b: RoadScreenPoint;
}

/** Twice a ring's area: over zero when its corners run counter-clockwise, east to north. */
function turnOf(ring: readonly GroundPoint[]): number {
  let sum = 0;
  ring.forEach((at, i) => {
    const next = ring[(i + 1) % ring.length] as GroundPoint;
    sum += at.east * next.north - next.east * at.north;
  });
  return sum;
}

/**
 * How far along the way from `a` to `b` it crosses the piece from `c` to `d`, as a share of the
 * way; `null` where they do not cross, each strictly inside the other.
 */
function crossedAt(a: GroundPoint, b: GroundPoint, c: GroundPoint, d: GroundPoint): number | null {
  const side = (p: GroundPoint, q: GroundPoint, r: GroundPoint) =>
    (q.east - p.east) * (r.north - p.north) - (q.north - p.north) * (r.east - p.east);
  const [fromC, fromD] = [side(a, b, c), side(a, b, d)];
  const [fromA, fromB] = [side(c, d, a), side(c, d, b)];
  if (fromC * fromD >= 0 || fromA * fromB >= 0) return null;
  return fromA / (fromA - fromB);
}

/** A body that stands in the way of a sight: its outline, and how high its top is. */
export type RoadBody = { readonly ring: readonly GroundPoint[]; readonly topM: number };

/**
 * A point of a roof is behind a body: the line of sight to it crosses the body's outline
 * under the body's top. A sight line that passes over a body — a lens above a low annex, a tall
 * roof's edge over a shed — is not stopped by it.
 */
export function roadHides(
  eye: RoadEye,
  at: GroundPoint,
  upM: number,
  roofs: readonly RoadBody[],
): boolean {
  // Just short of the point itself, which lies on its own roof's outline.
  const short = {
    east: eye.east + (at.east - eye.east) * SHORT_OF_POINT,
    north: eye.north + (at.north - eye.north) * SHORT_OF_POINT,
  };
  const sightUpAt = (share: number) => eye.heightM + (upM - eye.heightM) * SHORT_OF_POINT * share;
  return roofs.some(({ ring, topM }) =>
    ring.some((from, i) => {
      const share = crossedAt(eye, short, from, ring[(i + 1) % ring.length] as GroundPoint);
      return share !== null && sightUpAt(share) < topM;
    }),
  );
}
const SHORT_OF_POINT = 0.999;

/** Where the photo's lens stands: on the ground, and how high over it. */
export type RoadEye = GroundPoint & { readonly heightM: number };

/**
 * The pieces of each roof's top edge that a photo shows from `eye`: the eye stands on the outer
 * side of the piece, and no body stands between the eye and the piece's middle — a roof seen from
 * the street hides its own far notches. A roof of fewer than three corners has no sides.
 */
export function roadFacingEdges(eye: RoadEye, roofs: readonly RoadBody[]): readonly RoadEdge[] {
  const edges: RoadEdge[] = [];
  for (const { ring, topM } of roofs) {
    if (ring.length < 3) continue;
    const way = Math.sign(turnOf(ring));
    ring.forEach((from, i) => {
      const to = ring[(i + 1) % ring.length] as GroundPoint;
      // The eye's side of the piece: to its right when the ring runs counter-clockwise is outside.
      const side =
        (to.east - from.east) * (eye.north - from.north) -
        (to.north - from.north) * (eye.east - from.east);
      const middle = { east: (from.east + to.east) / 2, north: (from.north + to.north) / 2 };
      if (side * way < 0 && !roadHides(eye, middle, topM, roofs)) {
        edges.push({ from: { ...from, up: topM }, to: { ...to, up: topM } });
      }
    });
  }
  return edges;
}

/** An edge on the photo: the part in front of the lens; `null` when all of it is behind. */
export function roadEdgeOnPhoto(camera: RoadCamera, edge: RoadEdge): RoadEdgeLine | null {
  const ahead = roadNearClipped(camera, edge.from, edge.to);
  if (ahead === null) return null;
  const a = roadScreenOf(camera, ahead.from);
  const b = roadScreenOf(camera, ahead.to);
  return a === null || b === null ? null : { a, b };
}

/** The part of a line inside the photo's box, `margin` pixels in from each side; `null` for none. */
export function roadLineInBox(
  camera: Pick<RoadCamera, 'width' | 'height'>,
  line: RoadEdgeLine,
  margin: number,
): RoadEdgeLine | null {
  const dx = line.b.x - line.a.x;
  const dy = line.b.y - line.a.y;
  let from = 0;
  let to = 1;
  // Each side of the box cuts the line's share that lies outside it.
  const cuts: readonly (readonly [number, number])[] = [
    [-dx, line.a.x - margin],
    [dx, camera.width - margin - line.a.x],
    [-dy, line.a.y - margin],
    [dy, camera.height - margin - line.a.y],
  ];
  for (const [step, room] of cuts) {
    if (step === 0) {
      if (room < 0) return null;
      continue;
    }
    const at = room / step;
    if (step < 0) from = Math.max(from, at);
    else to = Math.min(to, at);
  }
  if (from >= to) return null;
  const point = (share: number) => ({ x: line.a.x + dx * share, y: line.a.y + dy * share });
  return { a: point(from), b: point(to) };
}

/** The room the grips need on the photo, in pixels: in from the box's sides, and from each other. */
export interface RoadGripRoom {
  readonly fromSides: number;
  readonly apart: number;
}

/** A grip on the line-up edge: where it shows, and the point of the roof's edge it holds. */
export interface RoadGrip {
  readonly at: RoadScreenPoint;
  readonly holds: ModelPoint;
}

/** Two grips, a quarter in from each end; one in the middle where the edge shows too short for two. */
const TWO_GRIPS = [0.25, 0.75] as const;
const ONE_GRIP = [0.5] as const;

/**
 * The edge a person drags to line the house up, and its two grips: of the edges that face the
 * camera, the one the photo shows longest, a quarter in from each end of what shows — or one grip
 * in its middle, where the two would stand nearer than `room.apart` pixels. `null` when the photo
 * shows no edge — the camera looks away from the house.
 */
export function roadLineUpEdge(
  camera: RoadCamera,
  edges: readonly RoadEdge[],
  room: RoadGripRoom,
): { readonly line: RoadEdgeLine; readonly grips: readonly RoadGrip[] } | null {
  let best: { line: RoadEdgeLine; upM: number; long: number } | null = null;
  for (const edge of edges) {
    const shown = roadEdgeOnPhoto(camera, edge);
    const line = shown === null ? null : roadLineInBox(camera, shown, room.fromSides);
    if (line === null) continue;
    const long = Math.hypot(line.b.x - line.a.x, line.b.y - line.a.y);
    if (best === null || long > best.long) best = { line, upM: edge.from.up, long };
  }
  if (best === null) return null;
  const { line, upM, long } = best;
  const grips: RoadGrip[] = [];
  // Half the edge lies between two grips.
  for (const share of long / 2 >= room.apart ? TWO_GRIPS : ONE_GRIP) {
    const at = {
      x: line.a.x + (line.b.x - line.a.x) * share,
      y: line.a.y + (line.b.y - line.a.y) * share,
    };
    // The edge lies at the roof's height: the spot's line of sight meets it there.
    const ground = roadGroundOf(camera, at, upM);
    if (ground !== null) grips.push({ at, holds: { ...ground, up: upM } });
  }
  return { line, grips };
}
