import type { GroundPoint } from './ground';
import { objectAxes, objectReach } from './objects-sides';
import { houseTurnOf } from './panel-holds';
import { besideThing } from './panel-thing-box';
import type { GuideSpan } from './roof-guide-spans';
import { distanceToSegment, pointInside, roofMiddle } from './roof-shape';
import { objectShapeOf, type SiteObject } from './site-objects';

/**
 * Many of one thing (frames 12 and 13): rows of copies of a picked thing — 12 roof
 * vents on a factory, a line of AC units — one copy beside it, and its mirror across a roof's middle
 * line. A copy is offered only where it has room.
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

/** Why a thing has no room: past its roof's edge or in its wall, on a roof from the ground, or taken. */
export type NoRoom = 'off_roof' | 'on_roof' | 'taken';

/** Why Best spot moves nothing: the thing stands best, each better place is taken, or none has room for it. */
export type NoBetter = 'here' | 'taken' | 'no_room';

/** Why a thing, `gapM` wider on every side, has no room at its place; `null` where it has (`roomOn`). */
export type RoomFor = (object: SiteObject, gapM?: number) => NoRoom | null;

/** A copy at a place: a new thing, free to move, that keeps no finder's key; a block's outline goes with it. */
function copyAt(object: SiteObject, id: string, at: GroundPoint): SiteObject {
  const { found: _key, locked: _held, outline, ...plain } = object;
  const by = { east: at.east - object.at.east, north: at.north - object.at.north };
  return {
    ...plain,
    ...(outline === undefined
      ? {}
      : { outline: outline.map((p) => ({ east: p.east + by.east, north: p.north + by.north })) }),
    id,
    at,
  };
}

const heldTo = (count: number) => Math.max(1, Math.min(OBJECT_ROWS_MAX, Math.round(count)));

/**
 * The way rows run: along the thing's own sides once it is turned, along its roof's while nobody turned
 * it, along the map's on the ground.
 */
const rowsTurnOf = (object: SiteObject, roof: readonly GroundPoint[] | null): number =>
  object.turnDeg !== 0 || roof === null ? object.turnDeg : houseTurnOf(roof, 0);

/** The ways rows can run from the thing: to its right and down the map first, as words are read. */
const ROWS_WAYS = [
  [1, -1],
  [-1, -1],
  [1, 1],
  [-1, 1],
] as const;

/** Every copy rows ask for, one way from the thing, which stands first and is not among them. */
function rowsAsked(
  object: SiteObject,
  rows: ObjectRows,
  turnDeg: number,
  [right, up]: readonly [number, number],
): SiteObject[] {
  const gap = Math.max(0, Math.min(OBJECT_ROWS_GAP_MAX_M, rows.gapM));
  const box = {
    at: object.at,
    halfWidth: object.width.metres / 2,
    halfDepth: object.depth.metres / 2,
    turnDeg: object.turnDeg,
  };
  // A box that stands aslant to its rows reaches farther along them than its own side.
  const { across, along } = objectAxes(turnDeg);
  const round = objectShapeOf(object) === 'round';
  const stepEast = (round ? object.width.metres : 2 * objectReach(box, across)) + gap;
  const stepNorth = (round ? object.depth.metres : 2 * objectReach(box, along)) + gap;
  const copies: SiteObject[] = [];
  for (let row = 0; row < heldTo(rows.down); row += 1) {
    for (let col = 0; col < heldTo(rows.across); col += 1) {
      if (row === 0 && col === 0) continue;
      const step = [right * col * stepEast, up * row * stepNorth] as const;
      const at = besideThing({ at: object.at, turnDeg }, ...step);
      copies.push(copyAt(object, `ghost:${copies.length}`, at));
    }
  }
  return copies;
}

/** What rows come to: the copies that have room, and how many of the rest have none or stand there already. */
export interface RowsFit {
  readonly copies: readonly SiteObject[];
  readonly noRoom: number;
  readonly filled: number;
}

/**
 * Rows of a thing on its roof (`null` on the ground), each copy where it has room. Of the four ways they
 * can run from the thing, the one with the most room, so a thing in a corner still gets its rows. A spot
 * a thing of its kind already holds counts as filled: Rows opened again over a grid offers what is new.
 */
export function rowsFitting(
  object: SiteObject,
  rows: ObjectRows,
  site: {
    readonly roof: readonly GroundPoint[] | null;
    readonly things: readonly SiteObject[];
    readonly roomFor: RoomFor;
  },
): RowsFit {
  const near = Math.min(object.width.metres, object.depth.metres) / 2;
  const alike = site.things.filter((thing) => thing.kind === object.kind);
  const isFilled = ({ at }: SiteObject) =>
    alike.some((thing) => Math.hypot(thing.at.east - at.east, thing.at.north - at.north) < near);
  const turnDeg = rowsTurnOf(object, site.roof);
  let best: RowsFit | null = null;
  for (const way of ROWS_WAYS) {
    const asked = rowsAsked(object, rows, turnDeg, way);
    const free = asked.filter((copy) => !isFilled(copy));
    const copies = free.filter((copy) => site.roomFor(copy) === null);
    const fit = { copies, noRoom: free.length - copies.length, filled: asked.length - free.length };
    if (best === null || fit.noRoom < best.noRoom) best = fit;
    if (best.noRoom === 0) break;
  }
  return best ?? { copies: [], noRoom: 0, filled: 0 };
}

/** How many steps out from a thing its copy looks for room, on each of its four sides. */
const COPY_STEPS = 6;

/**
 * A copy beside a thing, `gapM` clear of it: to its right, else its left, in front or behind, the nearest
 * with room; `null` with none.
 */
export function copyBeside(
  object: SiteObject,
  id: string,
  gapM: number,
  roomFor: RoomFor,
): SiteObject | null {
  const east = object.width.metres + gapM;
  const north = object.depth.metres + gapM;
  const beside = (right: number, away: number) =>
    copyAt(object, id, besideThing(object, right * east, away * north));
  for (let step = 1; step <= COPY_STEPS; step += 1) {
    const four = [beside(step, 0), beside(-step, 0), beside(0, -step), beside(0, step)];
    const free = four.find((copy) => roomFor(copy) === null);
    if (free !== undefined) return free;
  }
  return null;
}

/** A line's way, in radians from east; a line has no direction, so a side and its opposite share one. */
const wayOfLine = (from: GroundPoint, to: GroundPoint): number =>
  (Math.atan2(to.north - from.north, to.east - from.east) + Math.PI) % Math.PI;

/** Two ways closer than this, in radians, are one way: a rectangle has two middle lines, not four. */
const SAME_WAY_RAD = 0.02;

function waysApart(one: number, other: number): number {
  const apart = Math.abs(one - other);
  return Math.min(apart, Math.PI - apart);
}

/**
 * The middle lines Mirror reflects across on a roof, drawn while it waits for a tap: one through the
 * roof's middle along each way its sides run, from end to end of the roof.
 */
export function mirrorLinesOf(corners: readonly GroundPoint[]): GuideSpan[] {
  const middle = roofMiddle(corners);
  const lines: GuideSpan[] = [];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % corners.length] as GroundPoint;
    const length = Math.hypot(b.east - a.east, b.north - a.north);
    if (length === 0) return;
    const way = wayOfLine(a, b);
    if (lines.some((line) => waysApart(wayOfLine(line.from, line.to), way) < SAME_WAY_RAD)) return;
    const ue = (b.east - a.east) / length;
    const un = (b.north - a.north) / length;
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

/**
 * The drawn middle line a tap means: the line it is nearest to, or the one that runs along the roof's
 * side it is nearest to. A line wins over a side as near.
 */
function mirrorLineAt(corners: readonly GroundPoint[], tap: GroundPoint): GuideSpan | null {
  const lines = mirrorLinesOf(corners);
  const own = lines.map((line) => ({ far: distanceToSegment(tap, line.from, line.to), line }));
  const bySide = corners.flatMap((a, i) => {
    const b = corners[(i + 1) % corners.length] as GroundPoint;
    const way = wayOfLine(a, b);
    const line = lines.find((l) => waysApart(wayOfLine(l.from, l.to), way) < SAME_WAY_RAD);
    return line === undefined ? [] : [{ far: distanceToSegment(tap, a, b), line }];
  });
  const [first, ...rest] = [...own, ...bySide];
  if (first === undefined) return null;
  return rest.reduce((near, next) => (next.far < near.far ? next : near), first).line;
}

/**
 * The thing's mirror across the roof's middle line a tap means: a new thing, turned the mirror way;
 * `null` on a roof with no line.
 */
export function mirroredOf(
  object: SiteObject,
  corners: readonly GroundPoint[],
  tap: GroundPoint,
  id: string,
): SiteObject | null {
  const line = mirrorLineAt(corners, tap);
  if (line === null) return null;
  const long = Math.hypot(line.to.east - line.from.east, line.to.north - line.from.north) || 1;
  const e = (line.to.east - line.from.east) / long;
  const n = (line.to.north - line.from.north) / long;
  const across = (p: GroundPoint): GroundPoint => {
    const de = p.east - line.from.east;
    const dn = p.north - line.from.north;
    const dot = de * e + dn * n;
    return { east: line.from.east + 2 * dot * e - de, north: line.from.north + 2 * dot * n - dn };
  };
  const lineDeg = (Math.atan2(e, n) * 180) / Math.PI;
  const turned = 2 * lineDeg - object.turnDeg;
  const turnDeg = ((((turned + 180) % 360) + 360) % 360) - 180;
  const { outline } = object;
  return {
    ...copyAt(object, id, across(object.at)),
    // A mirror turns an outline the other way round: read backwards, it runs as it did.
    ...(outline === undefined ? {} : { outline: [...outline].reverse().map(across) }),
    turnDeg: turnDeg === -180 ? 180 : turnDeg,
  };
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
