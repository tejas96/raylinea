import type { EdgeStripRule } from '../format/steel-facts';
import type { SceneFace } from './roof-scene';
import { segmentsCross } from './roof-shape';
import { inRing, type P2, toSegment } from './steel-maker-input';

/**
 * Where the wind pulls hardest on a roof: the strip of the market's own code along every edge of the roof's outline, and along the ridge of a
 * two-sided roof, worked out from the roof's true size. Rail supports stand closer inside it, and the
 * screen says how many panels stand in it. India: IS 875 Part 3, Tables 6 and 7 — as wide as the wall
 * is high or 0.15 of the short side, the smaller.
 */

/** A line the strip runs along, seen from above. */
export type ZoneLine = readonly [P2, P2];

export interface RoofZones {
  /** How wide the strip is, m. */
  readonly widthM: number;
  /** What it was worked out from: the roof's short side and its walls' height, m. */
  readonly shortM: number;
  readonly wallM: number;
  /** Every line it runs along: the outline's edges, then the ridges where the code asks it. */
  readonly lines: readonly ZoneLine[];
  readonly source: string;
}

/** The convex hull of some points seen from above, round in one way (Andrew's monotone chain). */
export function hullOf(points: readonly P2[]): P2[] {
  const sorted = [...points].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  const turn = (o: P2, a: P2, b: P2) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: readonly P2[]) => {
    const out: P2[] = [];
    for (const p of list) {
      while (out.length >= 2 && turn(out[out.length - 2] as P2, out[out.length - 1] as P2, p) <= 0)
        out.pop();
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

/**
 * The roof's true size seen from above: the sides of the least rectangle round its outline. The least
 * rectangle has a side along one of the edges of the outline's convex hull, so each of those ways is
 * tried — a notched outline's own edges may miss it.
 */
export function roofSidesOf(ring: readonly P2[]): {
  readonly shortM: number;
  readonly longM: number;
} {
  let best = { area: Number.POSITIVE_INFINITY, shortM: 0, longM: 0 };
  const hull = ring.length < 3 ? ring : hullOf(ring);
  hull.forEach((a, i) => {
    const b = hull[(i + 1) % hull.length] as P2;
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (long < 1e-9) return;
    const [ux, uy] = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    let [lo, hi, near, far] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const [e, n] of ring) {
      const along = e * ux + n * uy;
      const across = -e * uy + n * ux;
      [lo, hi, near, far] = [
        Math.min(lo, along),
        Math.max(hi, along),
        Math.min(near, across),
        Math.max(far, across),
      ];
    }
    const [w, h] = [hi - lo, far - near];
    if (w * h < best.area) best = { area: w * h, shortM: Math.min(w, h), longM: Math.max(w, h) };
  });
  return { shortM: best.shortM, longM: best.longM };
}

/** The ridges of a roof's sides, seen from above, each once. */
export function ridgesOf(faces: readonly Pick<SceneFace, 'corners' | 'edges'>[]): ZoneLine[] {
  const out: ZoneLine[] = [];
  const near = (p: P2, q: P2) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.01;
  for (const face of faces) {
    face.edges.forEach((kind, i) => {
      if (kind !== 'ridge') return;
      const a = face.corners[i];
      const b = face.corners[(i + 1) % face.corners.length];
      if (a === undefined || b === undefined) return;
      const line: ZoneLine = [
        [a.east, a.north],
        [b.east, b.north],
      ];
      const had = out.some(
        ([p, q]) =>
          (near(p, line[0]) && near(q, line[1])) || (near(p, line[1]) && near(q, line[0])),
      );
      if (!had) out.push(line);
    });
  }
  return out;
}

/** How wide a roof's strip runs by its market's code, along its own sides; 0 where the code names none. */
export function edgeStripWidthOf(
  ring: readonly P2[],
  wallM: number,
  rule: EdgeStripRule | null | undefined,
): number {
  if (rule === null || rule === undefined || ring.length < 3) return 0;
  return Math.min(rule.heightShare * wallM, rule.sideShare * roofSidesOf(ring).shortM);
}

/** A roof's strip; `null` where the market's code names none, or the roof has no size. */
export function roofZonesOf(
  ring: readonly P2[],
  wallM: number,
  ridges: readonly ZoneLine[],
  rule: EdgeStripRule | null | undefined,
): RoofZones | null {
  const widthM = edgeStripWidthOf(ring, wallM, rule);
  if (rule === null || rule === undefined || !(widthM > 0)) return null;
  const { shortM } = roofSidesOf(ring);
  const outline = ring.map((a, i): ZoneLine => [a, ring[(i + 1) % ring.length] as P2]);
  return {
    widthM,
    shortM,
    wallM,
    lines: rule.ridge ? [...outline, ...ridges] : outline,
    source: rule.source,
  };
}

/** Whether a point seen from above stands in the strip. */
export const inZones = (zones: RoofZones, e: number, n: number): boolean =>
  zones.lines.some(([a, b]) => toSegment(a, b, e, n) < zones.widthM);

/**
 * The stretch of a straight path, between `x0` and `x1` along it, that stands within `w` of a line;
 * `null` where none does. The distance along the path has one valley, so the strip meets it once.
 */
function stretchNear(line: ZoneLine, from: P2, way: P2, w: number, x0: number, x1: number) {
  const far = (x: number) =>
    toSegment(line[0], line[1], from[0] + x * way[0], from[1] + x * way[1]);
  let [lo, hi] = [x0, x1];
  for (let k = 0; k < 40; k++) {
    const [m1, m2] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3];
    if (far(m1) < far(m2)) hi = m2;
    else lo = m1;
  }
  const mid = (lo + hi) / 2;
  if (far(mid) >= w) return null;
  const edge = (inside: number, outside: number) => {
    let [a, b] = [inside, outside];
    if (far(b) < w) return b;
    for (let k = 0; k < 30; k++) {
      const m = (a + b) / 2;
      if (far(m) < w) a = m;
      else b = m;
    }
    return a;
  };
  return [edge(mid, x0), edge(mid, x1)] as const;
}

/**
 * The stretches of a straight path in the strip: the path runs from `from` along the unit way `way`,
 * and the stretches are measured along it, between `x0` and `x1`, joined where they meet.
 */
export function zonesAlong(
  zones: RoofZones | null,
  from: P2,
  way: P2,
  x0: number,
  x1: number,
): [number, number][] {
  if (zones === null || x1 <= x0) return [];
  const all = zones.lines
    .map((line) => stretchNear(line, from, way, zones.widthM, x0, x1))
    .filter((one): one is readonly [number, number] => one !== null)
    .sort((p, q) => p[0] - q[0]);
  const out: [number, number][] = [];
  for (const [a, b] of all) {
    const last = out.at(-1);
    if (last !== undefined && a <= last[1] + 1e-9) last[1] = Math.max(last[1], b);
    else out.push([a, b]);
  }
  return out;
}

const ground = ([east, north]: P2) => ({ east, north });

/** Whether a panel, its four corners seen from above, stands in the strip: any part of it. */
export function panelInZones(zones: RoofZones, quad: readonly P2[]): boolean {
  for (const [a, b] of zones.lines) {
    if (quad.some(([e, n]) => toSegment(a, b, e, n) < zones.widthM)) return true;
    if (inRing(quad, a[0], a[1]) || inRing(quad, b[0], b[1])) return true;
    for (let i = 0; i < quad.length; i++) {
      const p = quad[i] as P2;
      const q = quad[(i + 1) % quad.length] as P2;
      if (segmentsCross(ground(a), ground(b), ground(p), ground(q))) return true;
      if (toSegment(p, q, a[0], a[1]) < zones.widthM || toSegment(p, q, b[0], b[1]) < zones.widthM)
        return true;
    }
  }
  return false;
}

/** How many of the panels stand in the strip. */
export const panelsInZones = (
  zones: RoofZones | null,
  quads: readonly (readonly P2[])[],
): number => (zones === null ? 0 : quads.filter((quad) => panelInZones(zones, quad)).length);
