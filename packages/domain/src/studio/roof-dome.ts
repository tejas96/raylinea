import type { GroundPoint } from './ground';
import type { BuiltFace, BuiltRoof, FaceCorner, FaceEdge } from './roof-faces';
import { pointInside, roofArea, roofMiddle } from './roof-shape';

/**
 * A dome over a roof's outline (the pencil plan's part 5): a cap of a sphere whose
 * edge leaves the outline at the roof's slope, built as rings of the outline drawn in toward its
 * middle — each ring the outline smaller and higher — and the faces between two rings, one for
 * each side. Each face is flat (its two edges along the rings run side by side), and the 3D view
 * shades them as one smooth face.
 */

const RADIANS = Math.PI / 180;
const FULL_TURN = 360;
/** How many rings the dome rises in: enough that its faces read round, few enough to stay light. */
const DOME_RINGS = 6;
/** A dome's edge leaves the outline at its slope, kept between these, in degrees. */
const DOME_SLOPE_MIN = 5;
const DOME_SLOPE_MAX = 85;

/** A dome over the outline, its edge at `slopeDeg`; `null` for an outline with no middle inside it. */
export function domeRoof(corners: readonly GroundPoint[], slopeDeg: number): BuiltRoof | null {
  const count = corners.length;
  const centre = roofMiddle(corners);
  if (count < 3 || roofArea(corners) === 0 || !pointInside(centre, corners)) return null;
  // The base's radius: how far its corners stand from the middle, on the mean.
  const base =
    corners.reduce((sum, c) => sum + Math.hypot(c.east - centre.east, c.north - centre.north), 0) /
    count;
  const edge = Math.min(Math.max(slopeDeg, DOME_SLOPE_MIN), DOME_SLOPE_MAX) * RADIANS;
  const sphere = base / Math.sin(edge);
  // Ring k stands at the sphere's angle t from the top: the outline drawn in by sin t / sin(edge).
  const ring = (k: number): FaceCorner[] => {
    const t = (edge * (DOME_RINGS - k)) / DOME_RINGS;
    const share = Math.sin(t) / Math.sin(edge);
    const up = sphere * (Math.cos(t) - Math.cos(edge));
    return corners.map((c) => ({
      east: centre.east + (c.east - centre.east) * share,
      north: centre.north + (c.north - centre.north) * share,
      up,
    }));
  };
  const rings = Array.from({ length: DOME_RINGS + 1 }, (_, k) => ring(k));
  const faces: BuiltFace[] = [];
  for (let k = 0; k < DOME_RINGS; k++) {
    const [low, high] = [rings[k] as FaceCorner[], rings[k + 1] as FaceCorner[]];
    for (let side = 0; side < count; side++) {
      const next = (side + 1) % count;
      const top = k === DOME_RINGS - 1;
      // The top ring is a point: its faces are triangles.
      const face = top
        ? [low[side], low[next], high[side]]
        : [low[side], low[next], high[next], high[side]];
      faces.push(builtFace(face as FaceCorner[], side, k === 0));
    }
  }
  const topM = sphere * (1 - Math.cos(edge));
  return { faces, topM };
}

/** One face of the dome, anticlockwise from above, with its slope and the way it goes down. */
function builtFace(ring: FaceCorner[], side: number, eave: boolean): BuiltFace {
  let twice = 0;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length] as FaceCorner;
    twice += a.east * b.north - b.east * a.north;
  });
  const corners = twice >= 0 ? ring : [...ring].reverse();
  const areaM2 = Math.abs(twice) / 2;
  const [a, b, c] = corners as [FaceCorner, FaceCorner, FaceCorner];
  // The plane's normal, from two of its sides.
  const u = { e: b.east - a.east, n: b.north - a.north, h: b.up - a.up };
  const v = { e: c.east - a.east, n: c.north - a.north, h: c.up - a.up };
  const normal = { e: u.n * v.h - u.h * v.n, n: u.h * v.e - u.e * v.h, h: u.e * v.n - u.n * v.e };
  const flat = Math.hypot(normal.e, normal.n);
  const slopeDeg = Math.atan2(flat, Math.abs(normal.h)) / RADIANS;
  const sign = normal.h < 0 ? -1 : 1;
  const downDeg = (Math.atan2(normal.e * sign, normal.n * sign) / RADIANS + FULL_TURN) % FULL_TURN;
  const edges = corners.map((from, i): FaceEdge => {
    const to = corners[(i + 1) % corners.length] as FaceCorner;
    return eave && from.up === 0 && to.up === 0 ? 'eave' : 'hip';
  });
  return {
    side,
    ring: 0,
    corners,
    edges,
    slopeDeg,
    downDeg,
    areaM2,
    surfaceM2: areaM2 / Math.max(Math.cos(slopeDeg * RADIANS), 1e-3),
    upper: false,
  };
}
