import type { Roof } from './document';
import type { GroundPoint } from './ground';
import { pointInside } from './roof-shape';
import { distanceToRing, ringBox } from './site-grid';

/**
 * How much of a drawn roof lies on the height map's building outlines: the roof
 * sampled on a half-metre grid, each sample looked for in the outlines. The scan's fit counts it at
 * each shift it tries; each roof's read counts it where the roof stands.
 */

/** The roofs are sampled on a grid this fine. */
const SAMPLE_M = 0.5;

/** A building's outline with its box, which most samples are turned away by. */
export interface Outline {
  readonly ring: readonly GroundPoint[];
  readonly west: number;
  readonly east: number;
  readonly south: number;
  readonly north: number;
}

/** The buildings' outlines with their boxes, moved by `shift` — the line-up, where one moves them. */
export function outlinesOf(
  rings: readonly (readonly GroundPoint[])[],
  shift: GroundPoint = { east: 0, north: 0 },
): Outline[] {
  return rings.map((outline) => {
    const ring = outline.map((p) => ({ east: p.east + shift.east, north: p.north + shift.north }));
    return { ring, ...ringBox(ring) };
  });
}

/** The sample points inside the roofs. */
export function samplesOf(roofs: readonly Pick<Roof, 'corners'>[]): GroundPoint[] {
  const points: GroundPoint[] = [];
  for (const { corners } of roofs) {
    const box = ringBox(corners);
    for (let east = box.west + SAMPLE_M / 2; east < box.east; east += SAMPLE_M) {
      for (let north = box.south + SAMPLE_M / 2; north < box.north; north += SAMPLE_M) {
        const point = { east, north };
        if (pointInside(point, corners)) points.push(point);
      }
    }
  }
  return points;
}

/** Whether a spot lies on one of the outlines. */
export function liesOnOutlines(
  { east, north }: GroundPoint,
  outlines: readonly Outline[],
): boolean {
  return outlines.some(
    (outline) =>
      east >= outline.west &&
      east <= outline.east &&
      north >= outline.south &&
      north <= outline.north &&
      pointInside({ east, north }, outline.ring),
  );
}

/** How many of the points, moved by `shift`, fall on the outlines. */
export function coverAt(
  points: readonly GroundPoint[],
  outlines: readonly Outline[],
  shift: GroundPoint,
): number {
  let count = 0;
  for (const point of points) {
    const moved = { east: point.east + shift.east, north: point.north + shift.north };
    if (liesOnOutlines(moved, outlines)) count += 1;
  }
  return count;
}

/**
 * The share of a roof that lies on the outlines, 0 to 1, counted `insetM` and more inside its edge
 * — where its height is read — or over the whole roof where it is too narrow for that. A roof too
 * small to sample has nothing to say against it: 1.
 */
export function shareOnOutlines(
  corners: readonly GroundPoint[],
  outlines: readonly Outline[],
  insetM: number,
): number {
  const all = samplesOf([{ corners }]);
  const inside = all.filter((point) => distanceToRing(point, corners) >= insetM);
  const points = inside.length > 0 ? inside : all;
  if (points.length === 0) return 1;
  return coverAt(points, outlines, { east: 0, north: 0 }) / points.length;
}
