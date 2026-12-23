import type { GroundPoint } from './ground';
import type { GuideSpan } from './roof-guide-spans';
import { distanceToSegment, pointInside } from './roof-shape';
import type { SiteObject } from './site-objects';

/**
 * Many of one thing (frames 12 and 13): rows of copies of a picked thing — 12 roof
 * vents on a factory, a line of AC units — and its mirror across a roof's middle line. Copies are
 * new things of their own, never found ones: a copy keeps no finder's key.
 */

/** Rows of copies: how many across and down, the picked thing counted, and the gap between them. */
export interface ObjectRows {
  readonly across: number;
  readonly down: number;
  readonly gapM: number;
}

export const OBJECT_ROWS_START: ObjectRows = { across: 3, down: 1, gapM: 0.5 };
/** At most this many across or down: 12 × 12 keeps a design far under its cap. */
export const OBJECT_ROWS_MAX = 12;
export const OBJECT_ROWS_GAP_MAX_M = 10;

/** A step along the thing's own sides, turned with it (clockwise from north). */
function along(object: SiteObject, east: number, north: number): GroundPoint {
  const rad = (-object.turnDeg * Math.PI) / 180;
  return {
    east: object.at.east + east * Math.cos(rad) - north * Math.sin(rad),
    north: object.at.north + east * Math.sin(rad) + north * Math.cos(rad),
  };
}

const copyAt = (object: SiteObject, id: string, at: GroundPoint): SiteObject => {
  const { found: _key, ...plain } = object;
  return { ...plain, id, at };
};

/**
 * The copies rows make, the picked thing first in its row and not among them: one id each, from
 * `ids`, in order; as many as `ids` holds at most.
 */
export function rowsOf(object: SiteObject, rows: ObjectRows, ids: readonly string[]): SiteObject[] {
  const across = Math.max(1, Math.min(OBJECT_ROWS_MAX, Math.round(rows.across)));
  const down = Math.max(1, Math.min(OBJECT_ROWS_MAX, Math.round(rows.down)));
  const gap = Math.max(0, Math.min(OBJECT_ROWS_GAP_MAX_M, rows.gapM));
  const stepEast = object.width.metres + gap;
  const stepNorth = object.depth.metres + gap;
  const copies: SiteObject[] = [];
  for (let row = 0; row < down; row += 1) {
    for (let col = 0; col < across; col += 1) {
      if (row === 0 && col === 0) continue;
      const id = ids[copies.length];
      if (id === undefined) return copies;
      copies.push(copyAt(object, id, along(object, col * stepEast, -row * stepNorth)));
    }
  }
  return copies;
}

/**
 * The copies rows would make, less each whose spot a thing of the same kind already holds: Rows
 * opened again over a grid it placed offers only what is new, never a second copy on a first.
 */
export function rowsUntaken(
  copies: readonly SiteObject[],
  things: readonly SiteObject[],
): SiteObject[] {
  return copies.filter(
    (copy) =>
      !things.some(
        (thing) =>
          thing.kind === copy.kind &&
          Math.hypot(thing.at.east - copy.at.east, thing.at.north - copy.at.north) <
            Math.min(copy.width.metres, copy.depth.metres) / 2,
      ),
  );
}

/** How many copies rows make. */
export const rowsCount = (rows: ObjectRows) =>
  Math.max(1, Math.min(OBJECT_ROWS_MAX, Math.round(rows.across))) *
    Math.max(1, Math.min(OBJECT_ROWS_MAX, Math.round(rows.down))) -
  1;

/** The roof's middle line nearest a tap: through the roof's middle, along the side nearest the tap. */
function middleLine(corners: readonly GroundPoint[], tap: GroundPoint) {
  const middle = {
    east: corners.reduce((sum, c) => sum + c.east, 0) / corners.length,
    north: corners.reduce((sum, c) => sum + c.north, 0) / corners.length,
  };
  let best = { far: Number.POSITIVE_INFINITY, e: 1, n: 0 };
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % corners.length] as GroundPoint;
    const e = b.east - a.east;
    const n = b.north - a.north;
    const length = Math.hypot(e, n) || 1;
    const t = Math.max(
      0,
      Math.min(1, ((tap.east - a.east) * e + (tap.north - a.north) * n) / (length * length)),
    );
    const far = Math.hypot(tap.east - (a.east + t * e), tap.north - (a.north + t * n));
    if (far < best.far) best = { far, e: e / length, n: n / length };
  });
  return { middle, e: best.e, n: best.n };
}

/**
 * The thing's mirror across the roof's middle line, along the side nearest the tap: a new thing,
 * turned the mirror way.
 */
export function mirroredOf(
  object: SiteObject,
  corners: readonly GroundPoint[],
  tap: GroundPoint,
  id: string,
): SiteObject {
  const { middle, e, n } = middleLine(corners, tap);
  const de = object.at.east - middle.east;
  const dn = object.at.north - middle.north;
  const dot = de * e + dn * n;
  // Reflect across the line through the middle along (e, n).
  const at = { east: middle.east + 2 * dot * e - de, north: middle.north + 2 * dot * n - dn };
  const lineDeg = (Math.atan2(e, n) * 180) / Math.PI;
  const turned = 2 * lineDeg - object.turnDeg;
  const turnDeg = ((((turned + 180) % 360) + 360) % 360) - 180;
  return { ...copyAt(object, id, at), turnDeg: turnDeg === -180 ? 180 : turnDeg };
}

/** Two ways closer than this, in radians, are one way: a rectangle has two middle lines, not four. */
const SAME_WAY_RAD = 0.02;

/**
 * The middle lines Mirror reflects across on a roof, drawn while it waits for a tap: one through the
 * roof's middle along each way its sides run, from end to end of the roof.
 */
export function mirrorLinesOf(corners: readonly GroundPoint[]): GuideSpan[] {
  const middle = {
    east: corners.reduce((sum, c) => sum + c.east, 0) / corners.length,
    north: corners.reduce((sum, c) => sum + c.north, 0) / corners.length,
  };
  const ways: number[] = [];
  const lines: GuideSpan[] = [];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % corners.length] as GroundPoint;
    const e = b.east - a.east;
    const n = b.north - a.north;
    const length = Math.hypot(e, n);
    if (length === 0) return;
    // A line has no direction: a side and its opposite run the same way.
    const way = (Math.atan2(n, e) + Math.PI) % Math.PI;
    const seen = ways.some((w) => {
      const apart = Math.abs(w - way);
      return Math.min(apart, Math.PI - apart) < SAME_WAY_RAD;
    });
    if (seen) return;
    ways.push(way);
    const ue = e / length;
    const un = n / length;
    const reach = corners.map((c) => (c.east - middle.east) * ue + (c.north - middle.north) * un);
    const from = Math.min(...reach);
    const to = Math.max(...reach);
    lines.push({
      from: { east: middle.east + from * ue, north: middle.north + from * un },
      to: { east: middle.east + to * ue, north: middle.north + to * un },
    });
  });
  return lines;
}

/** Why Mirror refused a tap: its copy would stand off the thing's roof, or on a roof from the ground. */
export type MirrorRefusal = 'off_roof' | 'on_roof';

/**
 * Why a mirror copy cannot stand where it would land, or `null` when it can: a thing on a roof
 * mirrors onto the same roof, and a thing on the ground onto the ground.
 */
export function mirrorRefusalOf(
  copy: SiteObject,
  onRoof: readonly GroundPoint[] | null,
  roofs: readonly (readonly GroundPoint[])[],
): MirrorRefusal | null {
  if (onRoof !== null) return pointInside(copy.at, onRoof) ? null : 'off_roof';
  return roofs.some((corners) => pointInside(copy.at, corners)) ? 'on_roof' : null;
}

/**
 * The roof a ground thing mirrors across, by a tap: the roof the tap lands in, else the roof with a
 * side nearest it; `null` with no roof.
 */
export function mirrorRoofAt(
  roofs: readonly (readonly GroundPoint[])[],
  tap: GroundPoint,
): number | null {
  const inside = roofs.findIndex((corners) => pointInside(tap, corners));
  if (inside >= 0) return inside;
  let best: number | null = null;
  let bestFar = Number.POSITIVE_INFINITY;
  for (const [index, corners] of roofs.entries()) {
    for (const [i, a] of corners.entries()) {
      const far = distanceToSegment(tap, a, corners[(i + 1) % corners.length] as GroundPoint);
      if (far < bestFar) {
        best = index;
        bestFar = far;
      }
    }
  }
  return best;
}
