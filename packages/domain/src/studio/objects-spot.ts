import type { GroundPoint } from './ground';
import { type ModelPoint, type RoofScene, type SightAt, tallestTopM } from './roof-scene';
import { pointInside } from './roof-shape';
import { facePlane, onFace, overFace, type Sight, sightAt } from './roof-sight';

/**
 * Where a thing stands (frame 7): on what is under it — a flat roof's top, a sloped
 * face or the ground. A tap's line of sight meets the nearest of them; a thing's foot is read at
 * its place on the roof it stands on, so a roof raised raises it.
 */

/** A place a thing can stand: the ground point, the roof under it by its place in the design, and its foot. */
export interface ObjectSpot {
  readonly at: GroundPoint;
  /** The roof it stands on, by its place in the design; `null` on the ground. */
  readonly roof: number | null;
  readonly upM: number;
}

/** The parts a thing may stand on: a roof's own top, an open shed's sheet, a hole's floor. */
const STANDS_ON = new Set(['body', 'sheet', 'floor']);
/** How far above the tallest roof the line of sight is first read. */
const ABOVE_M = 10;

const insideWithout = (
  at: GroundPoint,
  outer: readonly GroundPoint[],
  holes: readonly (readonly GroundPoint[])[],
) => pointInside(at, outer) && !holes.some((hole) => pointInside(at, hole));

/** Each flat top and sloped face a thing may stand on, as its roof and a height at a point. */
function tops(scene: RoofScene) {
  const flat = scene.prisms.filter((prism) => prism.top !== 'none' && STANDS_ON.has(prism.part));
  return { flat, faces: scene.faces };
}

/** A wall met this little under its top is the top's edge, where a thing may still stand. */
const EDGE_M = 1e-3;

/** Where the line crosses a ring's side, as its share from `from` to `to`; each crossing. */
export function ringCrossings(
  from: GroundPoint,
  to: GroundPoint,
  ring: readonly GroundPoint[],
): number[] {
  const de = to.east - from.east;
  const dn = to.north - from.north;
  return ring.flatMap((a, i) => {
    const b = ring[(i + 1) % ring.length] as GroundPoint;
    const se = b.east - a.east;
    const sn = b.north - a.north;
    const cross = de * sn - dn * se;
    if (Math.abs(cross) < 1e-12) return [];
    const t = ((a.east - from.east) * sn - (a.north - from.north) * se) / cross;
    const u = ((a.east - from.east) * dn - (a.north - from.north) * de) / cross;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [t] : [];
  });
}

/**
 * The height where the line of sight first meets a house's wall, under its top; 0 with none. A
 * thing cannot stand on a wall, and the ground behind it is hidden.
 */
function wallMet(scene: RoofScene, line: Sight): number {
  let met = 0;
  for (const prism of scene.prisms) {
    if (prism.part !== 'body' && prism.part !== 'parapet') continue;
    for (const t of ringCrossings(line.from, line.to, prism.outer)) {
      const up = line.from.up + (line.to.up - line.from.up) * t;
      if (up > prism.footM && up < prism.topM - EDGE_M) met = Math.max(met, up);
    }
  }
  return met;
}

/** The face's height at a plan point, from its plane; `null` when the face stands upright. */
function faceUpAt(corners: readonly ModelPoint[], at: GroundPoint): number | null {
  const plane = facePlane(corners);
  if (plane === null || Math.abs(plane.normal.h) < 1e-9) return null;
  const { a, normal } = plane;
  return a.up - (normal.e * (at.east - a.east) + normal.n * (at.north - a.north)) / normal.h;
}

/**
 * Where a tap's line of sight first meets a roof top, a face or the ground, and the place on the plan of
 * a house's wall it meets before that; `null` off the map.
 */
function sightMet(
  scene: RoofScene,
  sight: SightAt,
): { readonly spot: ObjectSpot; readonly wall: GroundPoint | null } | null {
  const highest = tallestTopM(scene) + ABOVE_M;
  const from = sight(highest);
  const to = sight(0);
  if (to === null) return null;
  if (from === null) return { spot: { at: to, roof: null, upM: 0 }, wall: null };
  const line: Sight = { from: { ...from, up: highest }, to: { ...to, up: 0 } };
  let best: ObjectSpot = { at: to, roof: null, upM: 0 };
  const { flat, faces } = tops(scene);
  for (const prism of flat) {
    const at = sightAt(line, prism.topM);
    if (prism.topM > best.upM && insideWithout(at, prism.outer, prism.holes)) {
      best = { at, roof: prism.roof, upM: prism.topM };
    }
  }
  for (const face of faces) {
    const up = onFace(line, face.corners);
    if (up === null || up <= best.upM) continue;
    const at = sightAt(line, up);
    if (!face.holes.some((hole) => pointInside(at, hole))) best = { at, roof: face.roof, upM: up };
  }
  const wallUp = wallMet(scene, line);
  return { spot: best, wall: wallUp > best.upM ? sightAt(line, wallUp) : null };
}

/**
 * Where a tap's line of sight first meets a roof top, a face or the ground; `null` off the map, or
 * where it meets a house's wall first.
 */
export function objectSpotAt(scene: RoofScene, sight: SightAt): ObjectSpot | null {
  const met = sightMet(scene, sight);
  return met === null || met.wall !== null ? null : met.spot;
}

/**
 * The place a tap means where it looks for a roof's side: a wall it meets first stands under its side,
 * so the wall's own place counts. `null` off the map.
 */
export function sideSpotAt(scene: RoofScene, sight: SightAt): GroundPoint | null {
  const met = sightMet(scene, sight);
  return met === null ? null : (met.wall ?? met.spot.at);
}

/**
 * A thing's foot on the roof it stands on, at its place: the top of the roof's flat part there, or
 * its face's height there; off them, the roof's top. On the ground, 0.
 */
export function objectFootAt(scene: RoofScene, roof: number | null, at: GroundPoint): number {
  if (roof === null) return 0;
  const { flat, faces } = tops(scene);
  let up: number | null = null;
  for (const prism of flat) {
    if (prism.roof !== roof || !insideWithout(at, prism.outer, prism.holes)) continue;
    up = Math.max(up ?? prism.topM, prism.topM);
  }
  for (const face of faces) {
    if (face.roof !== roof || !overFace(at, face.corners)) continue;
    const there = faceUpAt(face.corners, at);
    if (there !== null) up = Math.max(up ?? there, there);
  }
  return up ?? scene.levels[roof]?.topM ?? 0;
}

/**
 * How high our own house stands over a place of the ground: its highest top there, a parapet's too;
 * 0 beside it. A house is solid from its top to the ground, so a camera over this is never in it.
 */
export function houseTopAt(scene: RoofScene, at: GroundPoint): number {
  const stands = objectSpotAt(scene, () => at)?.upM ?? 0;
  const parapets = scene.prisms.filter(
    ({ part, outer, holes }) => part === 'parapet' && insideWithout(at, outer, holes),
  );
  return Math.max(stands, ...parapets.map((parapet) => parapet.topM));
}
