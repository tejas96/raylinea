import type { Roof, StudioDocument } from './document';
import { type GroundPoint, meanOf } from './ground';
import { facesMet } from './roof-faces-meet';
import { handFacesKept } from './roof-hand-faces';
import { alongOn, Graph, onOrIn, onRingEdge, type RoofLine } from './roof-line-cut';
import type { LineRef } from './roof-line-hand';
import { cornerAfter, distanceToSegment, nearestOnSegment, type RoofHandles } from './roof-shape';

/**
 * The lines on a roof (the pencil plan's 4.1 and 4.3), read back from the
 * faces it keeps: what a line is picked by, what a line's end slides along, and the roof a line
 * being traced lands on. The cut itself is `roof-line-cut.ts`.
 */

/** A line runs straight on through a point where it turns less than this, in degrees. */
const STRAIGHT_DEGREES = 1;

export { ROOF_LINE_SAME_M, type RoofCut, type RoofLine, roofCut } from './roof-line-cut';

/** Whether a run from `a` through `b` to `c` goes straight on at `b`. */
function straightOn(a: GroundPoint, b: GroundPoint, c: GroundPoint): boolean {
  const one = Math.atan2(b.north - a.north, b.east - a.east);
  const two = Math.atan2(c.north - b.north, c.east - b.east);
  let turn = Math.abs(two - one);
  if (turn > Math.PI) turn = 2 * Math.PI - turn;
  return turn <= (STRAIGHT_DEGREES * Math.PI) / 180;
}

/**
 * The lines on a roof, read back from its faces: every side of a face off the outline, once, and
 * sides that run straight on through a point joined as one line — a ridge crossed by a valley is
 * still the one line it was traced as.
 */
export function roofLinesOf(roof: Roof): RoofLine[] {
  const faces = handFacesKept(roof);
  if (faces.length === 0) return [];
  const graph = new Graph();
  for (const face of faces) {
    face.corners.forEach((from, i) => {
      const to = cornerAfter(face.corners, i);
      const middle = { east: (from.east + to.east) / 2, north: (from.north + to.north) / 2 };
      if (onRingEdge(roof.corners, middle)) return;
      graph.add(graph.pointOf(from), graph.pointOf(to), 0);
    });
  }
  const around = new Map<number, number[]>();
  for (const { u, v } of graph.edges.values()) {
    around.set(u, [...(around.get(u) ?? []), v]);
    around.set(v, [...(around.get(v) ?? []), u]);
  }
  const used = new Set<string>();
  const key = (u: number, v: number) => (u < v ? `${u}-${v}` : `${v}-${u}`);
  const point = (i: number) => graph.points[i] as GroundPoint;
  /** On from `v`, having come from `u`: the one unused edge that runs straight on, if any. */
  const onFrom = (u: number, v: number): number | null => {
    const ahead = (around.get(v) ?? []).filter(
      (w) => w !== u && !used.has(key(v, w)) && straightOn(point(u), point(v), point(w)),
    );
    return ahead.length === 1 ? (ahead[0] as number) : null;
  };
  const lines: RoofLine[] = [];
  for (const { u, v } of graph.edges.values()) {
    if (used.has(key(u, v))) continue;
    used.add(key(u, v));
    const run = [u, v];
    for (let w = onFrom(u, v); w !== null; w = onFrom(run.at(-2) as number, run.at(-1) as number)) {
      used.add(key(run.at(-1) as number, w));
      run.push(w);
    }
    for (let w = onFrom(v, u); w !== null; w = onFrom(run[1] as number, run[0] as number)) {
      used.add(key(run[0] as number, w));
      run.unshift(w);
    }
    lines.push([point(run[0] as number), point(run.at(-1) as number)]);
  }
  return lines;
}

/**
 * The roof a line being traced lands on: the top one that holds every point of it, on its edge or
 * inside, that is not a hole; `null` when no roof holds it all.
 */
export function lineRoofOf(
  document: StudioDocument,
  points: readonly GroundPoint[],
): number | null {
  if (points.length === 0) return null;
  for (let i = document.roofs.length - 1; i >= 0; i--) {
    const roof = document.roofs[i] as Roof;
    if (roof.kind?.is === 'hole') continue;
    if (points.every((point) => onOrIn(roof.corners, point))) return i;
  }
  return null;
}

/** Whether a point lies on a roof's edge or on a line already on it. */
export function onEdgeOrLine(roof: Roof, point: GroundPoint): boolean {
  if (onRingEdge(roof.corners, point)) return true;
  return roofLinesOf(roof).some((line) =>
    line.slice(1).some((to, i) => alongOn(point, line[i] as GroundPoint, to) !== null),
  );
}
/** The nearest point to `at` on any of the segments given; `null` with none. */
export function nearestAlong(
  segments: readonly (readonly [GroundPoint, GroundPoint])[],
  at: GroundPoint,
): GroundPoint | null {
  let best: GroundPoint | null = null;
  let far = Number.POSITIVE_INFINITY;
  for (const [from, to] of segments) {
    const on = nearestOnSegment(at, from, to);
    const gap = Math.hypot(on.east - at.east, on.north - at.north);
    if (gap < far) {
      far = gap;
      best = on;
    }
  }
  return best;
}

/** Each straight piece of a roof's edge and of the lines on it that a point lies on. */
export function segmentsUnder(
  outline: readonly GroundPoint[],
  lines: readonly RoofLine[],
  point: GroundPoint,
): (readonly [GroundPoint, GroundPoint])[] {
  const all: (readonly [GroundPoint, GroundPoint])[] = [
    ...outline.map((from, i) => [from, cornerAfter(outline, i)] as const),
    ...lines.flatMap((line) => line.slice(1).map((to, i) => [line[i] as GroundPoint, to] as const)),
  ];
  return all.filter(([from, to]) => alongOn(point, from, to) !== null);
}

/** How far out a handle looks for room, in handle rooms, and in how many ways round. */
const HANDLE_REACHES = 4;
const HANDLE_WAYS = 8;

/** The nearest place to `at`, a half room at a time and in eight ways round, where `clear` holds. */
function nearestClear(
  at: GroundPoint,
  gap: number,
  clear: (point: GroundPoint) => boolean,
): GroundPoint {
  if (clear(at)) return at;
  for (let step = 1; step <= HANDLE_REACHES * 2; step++) {
    for (let way = 0; way < HANDLE_WAYS; way++) {
      // North first, then round: the same place each time.
      const angle = Math.PI / 2 + (way * 2 * Math.PI) / HANDLE_WAYS;
      const point = {
        east: at.east + (Math.cos(angle) * (step * gap)) / 2,
        north: at.north + (Math.sin(angle) * (step * gap)) / 2,
      };
      if (clear(point)) return point;
    }
  }
  return at;
}

/**
 * The move and turn handles stepped aside from the lines on a roof and from its faces' arrows
 * (the pencil plan's 4.3), as labels step aside from handles: a handle within a handle's room of
 * a line or an arrow moves to the nearest place a room clear of all of them, so a finger finds
 * the line, the arrow and the handle each.
 */
export function handlesClearOfLines(handles: RoofHandles, roof: Roof, gap: number): RoofHandles {
  const lines = roofLinesOf(roof);
  // The arrows stand where the top view draws them: at the middle of each face as it stands, with
  // every corner of another face on its sides put in.
  const kept = handFacesKept(roof);
  const arrows = facesMet(
    roof.corners,
    kept.map((face) => ({
      corners: face.corners,
      lowSide: face.lowSide,
      slopeDeg: 0,
      byPerson: false,
    })),
  ).map((face) => meanOf(face.corners));
  if (lines.length === 0 && arrows.length === 0) return handles;
  const clear = (point: GroundPoint) =>
    lines.every((line) => {
      const [from, to] = [line[0], line.at(-1)];
      return from === undefined || to === undefined || distanceToSegment(point, from, to) >= gap;
    }) &&
    arrows.every((arrow) => Math.hypot(point.east - arrow.east, point.north - arrow.north) >= gap);
  const move = nearestClear(handles.move, gap, clear);
  // The turn handle keeps a room from the move handle too, so a press finds the one meant.
  const apart = (point: GroundPoint) =>
    clear(point) && Math.hypot(point.east - move.east, point.north - move.north) >= gap;
  return { ...handles, move, turn: nearestClear(handles.turn, gap, apart) };
}

/**
 * The line a tap lands on: within `reach` of it, on the top roof under the tap — a roof on top
 * is the one tapped, and a hole is the roof it is cut in; the nearest line there. `null` off every
 * line.
 */
export function lineAt(document: StudioDocument, at: GroundPoint, reach: number): LineRef | null {
  for (let roof = document.roofs.length - 1; roof >= 0; roof--) {
    const held = document.roofs[roof] as Roof;
    if (held.kind?.is === 'hole' || !onOrIn(held.corners, at)) continue;
    const lines = roofLinesOf(held);
    let best: LineRef | null = null;
    let far = reach;
    lines.forEach((line, index) => {
      const [from, to] = [line[0], line.at(-1)];
      if (from === undefined || to === undefined) return;
      const gap = distanceToSegment(at, from, to);
      if (gap <= far) {
        far = gap;
        best = { roof, line: index };
      }
    });
    return best;
  }
  return null;
}
