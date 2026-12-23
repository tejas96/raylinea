import type { Roof, StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { objectsOf } from './objects-edit';
import type { PanelsMove } from './panel-places';
import { stepOf } from './picture-places';
import type { SiteObject } from './site-objects';

/**
 * A thing rides with its roof (review fix): a roof moved or turned whole takes the
 * things on it the same way, and a roof deleted takes them with it — in the same change, so one
 * Undo brings both back. A roof reshaped (a corner dragged) leaves its things where they stand. A
 * new height needs nothing here: a thing stands on its roof's top as the roof stands.
 */

/** Within a millimetre: a roof turned whole keeps every corner's place against the others. */
const SAME_M = 0.001;

/** How a roof moved whole: turned by `turnDeg` about the first corner, then shifted. */
export interface RoofMove {
  readonly from: GroundPoint;
  readonly to: GroundPoint;
  readonly turnRad: number;
}

const angle = (a: GroundPoint, b: GroundPoint) => Math.atan2(b.north - a.north, b.east - a.east);

/** Where a point that stands on a roof goes with it. */
export function movedWith(point: GroundPoint, move: RoofMove): GroundPoint {
  const east = point.east - move.from.east;
  const north = point.north - move.from.north;
  const cos = Math.cos(move.turnRad);
  const sin = Math.sin(move.turnRad);
  return {
    east: move.to.east + east * cos - north * sin,
    north: move.to.north + east * sin + north * cos,
  };
}

/** A roof's turn clockwise from north, in degrees: its own is counter-clockwise in east-north. */
export const clockwiseDegOf = (move: RoofMove): number => (-move.turnRad * 180) / Math.PI;

/** The roof's move when every corner went the same way; `null` when it was reshaped or did not move. */
export function roofMoveOf(before: Roof, after: Roof): RoofMove | null {
  const [a0, a1] = before.corners;
  const [b0, b1] = after.corners;
  if (a0 === undefined || a1 === undefined || b0 === undefined || b1 === undefined) return null;
  if (before.corners.length !== after.corners.length) return null;
  // A move may round each corner to the centimetre it is kept to (a picture switched to), so it is
  // told as every other step of a roof is; a turn is never rounded.
  if (stepOf(before, after) !== null) return { from: a0, to: b0, turnRad: 0 };
  const move = { from: a0, to: b0, turnRad: angle(b0, b1) - angle(a0, a1) };
  const still = Math.abs(a0.east - b0.east) < SAME_M && Math.abs(a0.north - b0.north) < SAME_M;
  if (still && Math.abs(move.turnRad) < 1e-6) return null;
  const whole = before.corners.every((corner, i) => {
    const there = movedWith(corner, move);
    const now = after.corners[i] as GroundPoint;
    return Math.abs(there.east - now.east) < SAME_M && Math.abs(there.north - now.north) < SAME_M;
  });
  return whole ? move : null;
}

const turnKept = (deg: number) => {
  const kept = ((((deg + 180) % 360) + 360) % 360) - 180;
  return kept === -180 ? 180 : kept;
};

function riding(object: SiteObject, move: RoofMove): SiteObject {
  const outline = object.outline?.map((point) => movedWith(point, move));
  return {
    ...object,
    at: movedWith(object.at, move),
    turnDeg: turnKept(object.turnDeg + clockwiseDegOf(move)),
    ...(outline === undefined ? {} : { outline }),
  };
}

/** How each roof went in a change, by id: moved whole, or gone. A roof that stayed or was reshaped has no entry. */
export function roofRidesOf(
  before: StudioDocument,
  after: StudioDocument,
): ReadonlyMap<string, RoofMove | 'gone'> {
  const now = new Map(after.roofs.map((roof) => [roof.id, roof]));
  const moves = new Map<string, RoofMove | 'gone'>();
  for (const roof of before.roofs) {
    const there = now.get(roof.id);
    if (there === undefined) {
      moves.set(roof.id, 'gone');
      continue;
    }
    if (there === roof) continue;
    const move = roofMoveOf(roof, there);
    if (move !== null) moves.set(roof.id, move);
  }
  return moves;
}

/**
 * How what stands on each roof that moved whole goes with it, by id: its points, and its turn. A
 * roof gone, reshaped or still has none. The panels and the steel ride by it alike.
 */
export function roofMovesOf(
  before: StudioDocument,
  after: StudioDocument,
): ReadonlyMap<string, PanelsMove> {
  const moves = new Map<string, PanelsMove>();
  for (const [id, move] of roofRidesOf(before, after)) {
    if (move === 'gone') continue;
    moves.set(id, { place: (point) => movedWith(point, move), turnDeg: clockwiseDegOf(move) });
  }
  return moves;
}

/**
 * The design after a change, its things riding with their roofs. The same design when nothing a
 * thing stands on moved or went. A change that placed the things itself (a first true length) moves
 * none of them twice: only the ones on a roof that is gone go.
 */
export function objectsRiding(before: StudioDocument, after: StudioDocument): StudioDocument {
  const objects = objectsOf(after);
  if (objects.length === 0 || before.roofs === after.roofs) return after;
  const moves = roofRidesOf(before, after);
  if (moves.size === 0) return after;
  const placed = after.objects !== before.objects;
  let changed = false;
  const next: SiteObject[] = [];
  for (const object of objects) {
    const move = object.on === undefined ? undefined : moves.get(object.on);
    if (move === undefined || (placed && move !== 'gone')) {
      next.push(object);
      continue;
    }
    changed = true;
    if (move !== 'gone') next.push(riding(object, move));
  }
  return changed ? { ...after, objects: next } : after;
}
