import type { GroundPoint } from './ground';
import { cornerAfter, distanceToSegment, pointInside, twiceSignedArea } from './roof-shape';

/**
 * Lines a person traces on a roof (the pencil plan's 4.1 and 4.3): what you
 * draw is what you get. The roof's outline and its lines cut it into faces — each closed area one
 * face. The studio adds no line and moves no line. A line with an end that meets nothing is loose:
 * it cuts nothing until another line meets it. The faces are stored as the hand faces the roof
 * already keeps (`shape.faces`), so a line is never stored: it is read back from the faces.
 */

/** Two points this close are one: the centimetre a stored corner is kept to, on both axes. */
export const ROOF_LINE_SAME_M = 0.015;

/** A line as traced: two points or more, each where a tap fell. */
export type RoofLine = readonly GroundPoint[];

export const same = (a: GroundPoint, b: GroundPoint) =>
  Math.hypot(a.east - b.east, a.north - b.north) <= ROOF_LINE_SAME_M;

/** How far along a segment a point lies on it, 0 to 1; `null` off it. */
export function alongOn(point: GroundPoint, from: GroundPoint, to: GroundPoint): number | null {
  if (distanceToSegment(point, from, to) > ROOF_LINE_SAME_M) return null;
  const dx = to.east - from.east;
  const dy = to.north - from.north;
  const span = dx * dx + dy * dy;
  return span === 0 ? 0 : ((point.east - from.east) * dx + (point.north - from.north) * dy) / span;
}

/** Where two segments cross, inside both; `null` where they run side by side or miss. */
function crossing(
  a: GroundPoint,
  b: GroundPoint,
  c: GroundPoint,
  d: GroundPoint,
): GroundPoint | null {
  const r = { east: b.east - a.east, north: b.north - a.north };
  const s = { east: d.east - c.east, north: d.north - c.north };
  const across = r.east * s.north - r.north * s.east;
  if (Math.abs(across) < 1e-12) return null;
  const t = ((c.east - a.east) * s.north - (c.north - a.north) * s.east) / across;
  const u = ((c.east - a.east) * r.north - (c.north - a.north) * r.east) / across;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { east: a.east + r.east * t, north: a.north + r.north * t };
}

/** A point on the ring's edge, or inside it. */
export function onOrIn(ring: readonly GroundPoint[], point: GroundPoint): boolean {
  return (
    pointInside(point, ring) ||
    ring.some((a, i) => distanceToSegment(point, a, cornerAfter(ring, i)) <= ROOF_LINE_SAME_M)
  );
}

/** A point on the ring's edge. */
export function onRingEdge(ring: readonly GroundPoint[], point: GroundPoint): boolean {
  return ring.some((a, i) => distanceToSegment(point, a, cornerAfter(ring, i)) <= ROOF_LINE_SAME_M);
}

interface Piece {
  readonly from: GroundPoint;
  readonly to: GroundPoint;
  /** The traced line it is part of; −1 for the outline. */
  readonly line: number;
}

/** What an outline and its lines make: the faces, and the lines still loose. */
export interface RoofCut {
  /** Each closed area, anticlockwise from above. */
  readonly faces: readonly (readonly GroundPoint[])[];
  /** The lines (by their place in the list given) with an end that meets nothing yet. */
  readonly loose: readonly number[];
}

/** A graph of points and the edges between them, each edge knowing the lines it came from. */
export class Graph {
  readonly points: GroundPoint[] = [];
  readonly edges = new Map<string, { u: number; v: number; lines: Set<number> }>();

  pointOf(at: GroundPoint): number {
    const found = this.points.findIndex((point) => same(point, at));
    if (found >= 0) return found;
    this.points.push(at);
    return this.points.length - 1;
  }

  add(u: number, v: number, line: number): void {
    if (u === v) return;
    const key = u < v ? `${u}-${v}` : `${v}-${u}`;
    const edge = this.edges.get(key) ?? { u, v, lines: new Set<number>() };
    edge.lines.add(line);
    this.edges.set(key, edge);
  }

  degrees(): Map<number, number> {
    const degree = new Map<number, number>();
    for (const { u, v } of this.edges.values()) {
      degree.set(u, (degree.get(u) ?? 0) + 1);
      degree.set(v, (degree.get(v) ?? 0) + 1);
    }
    return degree;
  }
}

/** Every piece split where another piece crosses it or ends on it, laid into one graph. */
function graphOf(pieces: readonly Piece[]): Graph {
  const graph = new Graph();
  pieces.forEach((piece, i) => {
    const stops = [
      { along: 0, at: piece.from },
      { along: 1, at: piece.to },
    ];
    pieces.forEach((other, j) => {
      if (i === j) return;
      for (const end of [other.from, other.to]) {
        const along = alongOn(end, piece.from, piece.to);
        if (along !== null) stops.push({ along, at: end });
      }
      const at = crossing(piece.from, piece.to, other.from, other.to);
      if (at !== null) stops.push({ along: alongOn(at, piece.from, piece.to) ?? 0, at });
    });
    stops.sort((a, b) => a.along - b.along);
    const ids = stops.map((stop) => graph.pointOf(stop.at));
    ids.forEach((id, k) => {
      const next = ids[k + 1];
      if (next !== undefined) graph.add(id, next, piece.line);
    });
  });
  return graph;
}

/** Takes away every edge outside the outline: a line traced on past the roof's edge. */
function keptInside(graph: Graph, outline: readonly GroundPoint[]): void {
  for (const [key, { u, v }] of graph.edges) {
    const a = graph.points[u] as GroundPoint;
    const b = graph.points[v] as GroundPoint;
    if (!onOrIn(outline, { east: (a.east + b.east) / 2, north: (a.north + b.north) / 2 })) {
      graph.edges.delete(key);
    }
  }
}

/** Takes away the edges with an end that meets no other, again until none is left. */
function deadEndsTaken(graph: Graph, drop: (key: string, lines: Set<number>) => void): void {
  for (;;) {
    const degree = graph.degrees();
    const dead = [...graph.edges].filter(
      ([, edge]) => degree.get(edge.u) === 1 || degree.get(edge.v) === 1,
    );
    if (dead.length === 0) return;
    for (const [key, edge] of dead) drop(key, edge.lines);
  }
}

/** The points joined to the outline by edges. */
function reachedFromOutline(graph: Graph): Set<number> {
  const reached = new Set<number>();
  for (const edge of graph.edges.values()) {
    if (edge.lines.has(-1)) reached.add(edge.u).add(edge.v);
  }
  let grew = true;
  while (grew) {
    grew = false;
    for (const { u, v } of graph.edges.values()) {
      if (reached.has(u) === reached.has(v)) continue;
      reached.add(u).add(v);
      grew = true;
    }
  }
  return reached;
}

/**
 * Takes away what cuts nothing, and says which lines it was: an edge with an end that meets no
 * other, then a ring of lines that meets no edge of the outline.
 */
function looseTaken(graph: Graph): Set<number> {
  const loose = new Set<number>();
  const drop = (key: string, lines: Set<number>) => {
    for (const line of lines) if (line >= 0) loose.add(line);
    graph.edges.delete(key);
  };
  deadEndsTaken(graph, drop);
  const reached = reachedFromOutline(graph);
  for (const [key, edge] of graph.edges) if (!reached.has(edge.u)) drop(key, edge.lines);
  return loose;
}

/** Each point's neighbours, in order anticlockwise from east. */
function aroundOf(graph: Graph): Map<number, number[]> {
  const around = new Map<number, number[]>();
  const link = (u: number, v: number) => around.set(u, [...(around.get(u) ?? []), v]);
  for (const { u, v } of graph.edges.values()) {
    link(u, v);
    link(v, u);
  }
  const angle = (u: number, v: number) => {
    const a = graph.points[u] as GroundPoint;
    const b = graph.points[v] as GroundPoint;
    return Math.atan2(b.north - a.north, b.east - a.east);
  };
  for (const [u, list] of around) list.sort((a, b) => angle(u, a) - angle(u, b));
  return around;
}

/** The ring walked from `start` to `first`, each step turning as far right as it can. */
function walkFrom(
  around: Map<number, number[]>,
  walked: Set<string>,
  start: number,
  first: number,
): number[] {
  const ring: number[] = [];
  let [u, v] = [start, first];
  do {
    walked.add(`${u}>${v}`);
    ring.push(u);
    const next = around.get(v) as number[];
    const w = next[(next.indexOf(u) - 1 + next.length) % next.length] as number;
    [u, v] = [v, w];
  } while (!(u === start && v === first) && !walked.has(`${u}>${v}`));
  return ring;
}

/** The closed areas of the graph, each walked with its ground on the left. */
function areasOf(graph: Graph): GroundPoint[][] {
  const around = aroundOf(graph);
  const walked = new Set<string>();
  const areas: GroundPoint[][] = [];
  for (const [start, list] of around) {
    for (const first of list) {
      if (walked.has(`${start}>${first}`)) continue;
      const points = walkFrom(around, walked, start, first).map(
        (i) => graph.points[i] as GroundPoint,
      );
      // The outside is walked clockwise; every closed area anticlockwise.
      if (twiceSignedArea(points) / 2 > ROOF_LINE_SAME_M ** 2) areas.push(points);
    }
  }
  return areas;
}

/** Whether a point turns a ring: not straight on between the points before and after it. */
function turnsAt(ring: readonly GroundPoint[], i: number): boolean {
  const before = ring[(i - 1 + ring.length) % ring.length] as GroundPoint;
  const at = ring[i] as GroundPoint;
  const after = cornerAfter(ring, i);
  return distanceToSegment(at, before, after) > ROOF_LINE_SAME_M / 2;
}

/**
 * A face's points: those where it turns, where another face has a corner (so the two meet there
 * in 3D) and the outline's own corners. A loose line's end left on an edge goes.
 */
function cleaned(
  faces: readonly GroundPoint[][],
  outline: readonly GroundPoint[],
): GroundPoint[][] {
  const held = (point: GroundPoint, face: number) =>
    outline.some((corner) => same(corner, point)) ||
    faces.some((other, j) => j !== face && other.some((corner) => same(corner, point)));
  return faces.map((ring, face) =>
    ring.filter((point, i) => turnsAt(ring, i) || held(point, face)),
  );
}

/**
 * An outline cut by lines: each closed area is one face. A line past the outline is cut at its
 * edge; a line with an end that meets nothing, or a ring of lines that meets nothing, is loose.
 */
export function roofCut(outline: readonly GroundPoint[], lines: readonly RoofLine[]): RoofCut {
  const pieces: Piece[] = [
    ...outline.map((from, i) => ({ from, to: cornerAfter(outline, i), line: -1 })),
    ...lines.flatMap((line, at) =>
      line.slice(1).map((to, i) => ({ from: line[i] as GroundPoint, to, line: at })),
    ),
  ];
  const graph = graphOf(pieces);
  keptInside(graph, outline);
  const loose = looseTaken(graph);
  return { faces: cleaned(areasOf(graph), outline), loose: [...loose].sort((a, b) => a - b) };
}
