import type { GroundPoint } from './ground';
import { distanceToSegment, pointInside, segmentsCross } from './roof-shape';
import { groundRing, nearBox, type P2, type SteelKeepOff } from './steel-maker-input';

/**
 * A straight bar or line seen from above against what keeps off it: over a hatch's or
 * a skylight's area, or nearer a drain or a slab joint than it keeps. The cable frame lays its lines by
 * it, and the checker finds a bar over an opening by it.
 */

/** Whether a segment seen from above passes over an area: by their boxes first, then by its shape. */
export function segmentOver(area: SteelKeepOff, a: P2, b: P2): boolean {
  const { box } = area;
  if (
    Math.max(a[0], b[0]) < box.west ||
    Math.min(a[0], b[0]) > box.east ||
    Math.max(a[1], b[1]) < box.south ||
    Math.min(a[1], b[1]) > box.north
  )
    return false;
  const ring = groundRing(area.ring);
  const [p, q] = [ground(a), ground(b)];
  if (pointInside(p, ring) || pointInside(q, ring)) return true;
  return ring.some((c, i) => segmentsCross(p, q, c, ring[(i + 1) % ring.length] as GroundPoint));
}

const ground = ([east, north]: P2): GroundPoint => ({ east, north });

/** How near two segments seen from above come: 0 where they cross. */
function segmentsApart(a: P2, b: P2, c: P2, d: P2): number {
  const [p, q, r, s] = [ground(a), ground(b), ground(c), ground(d)];
  if (segmentsCross(p, q, r, s)) return 0;
  return Math.min(
    distanceToSegment(p, r, s),
    distanceToSegment(q, r, s),
    distanceToSegment(r, p, q),
    distanceToSegment(s, p, q),
  );
}

/**
 * Whether a segment seen from above meets what keeps off it: crosses an area, or passes nearer a line
 * kept `apart` (a drain's point, a slab joint) than that.
 */
export function segmentMeets(off: SteelKeepOff, a: P2, b: P2): boolean {
  const { apart } = off;
  if (apart === undefined) return segmentOver(off, a, b);
  const half = Math.hypot(b[0] - a[0], b[1] - a[1]) / 2;
  if (!nearBox(off.box, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, apart + half)) return false;
  return off.ring.some((c, i) => {
    const d = off.ring[i + 1];
    return d !== undefined && segmentsApart(a, b, c, d) < apart;
  });
}
