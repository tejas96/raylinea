import type { GroundPoint } from './ground';
import { cornerAfter, distanceToSegment } from './roof-shape';

/** A point on the screen, in CSS pixels, y down. */
export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

/** Whether a point lies inside a polygon (even-odd). */
export function inside(point: ScreenPoint, corners: readonly ScreenPoint[]): boolean {
  let within = false;
  for (let i = 0, j = corners.length - 1; i < corners.length; j = i++) {
    const a = corners[i] as ScreenPoint;
    const b = corners[j] as ScreenPoint;
    if (a.y > point.y !== b.y > point.y) {
      const crossX = ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x;
      if (point.x < crossX) within = !within;
    }
  }
  return within;
}

/** Whether a label's box lies over a roof: a corner of either inside the other. */
export function overRoof(box: readonly ScreenPoint[], corners: readonly ScreenPoint[]): boolean {
  return box.some((point) => inside(point, corners)) || corners.some((point) => inside(point, box));
}

/** How far a point lies from a roof's outline. */
function farFromOutline(point: ScreenPoint, corners: readonly ScreenPoint[]): number {
  const at = ({ x, y }: ScreenPoint): GroundPoint => ({ east: x, north: y });
  const ring = corners.map(at);
  return Math.min(
    ...ring.map((from, i) => distanceToSegment(at(point), from, cornerAfter(ring, i))),
  );
}

/** Nearer by less than this, a label still reads as its own roof's: a side two roofs share is as near. */
const NEARER_PX = 1;

/** Whether a label's middle stands nearer to another roof than to its own: it would read as that one's. */
export function readsAsOther(
  middle: ScreenPoint,
  own: readonly ScreenPoint[],
  other: readonly ScreenPoint[],
): boolean {
  return farFromOutline(middle, other) < farFromOutline(middle, own) - NEARER_PX;
}

/** Whether a roof stands within another (a stair room on its terrace): its labels lie over it. */
export function standsWithin(roof: readonly ScreenPoint[], other: readonly ScreenPoint[]): boolean {
  const middle = {
    x: roof.reduce((sum, point) => sum + point.x, 0) / Math.max(1, roof.length),
    y: roof.reduce((sum, point) => sum + point.y, 0) / Math.max(1, roof.length),
  };
  return inside(middle, other);
}
