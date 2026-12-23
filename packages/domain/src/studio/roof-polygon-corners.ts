import type { GroundPoint } from './ground';

/**
 * Rings made ready for the shape library, and read back from it. Where an
 * edge runs a last digit off another edge, or off due north or east, the library throws or leaves
 * out a shape without a word; where the two say the same corners, it does neither.
 */

/**
 * A corner this close to an edge lies on it, and two values this close are one, in metres. A value
 * moves by up to two of these: under the 1e-6 m within which a roof's profile knows its own lines.
 */
const ON_EDGE_M = 1e-7;

type Ring = readonly GroundPoint[];

/** Shapes' rings with their shared corners said alike. */
interface SharedCorners {
  readonly shapes: readonly (readonly Ring[])[];
  /** The corners a ring has on a straight side of its own: a person put them there. */
  readonly ownStraight: Ring;
}

/** The nearest point of a segment to a point, and how far it is. */
export function nearestOn(point: GroundPoint, from: GroundPoint, to: GroundPoint) {
  const dx = to.east - from.east;
  const dy = to.north - from.north;
  const span = dx * dx + dy * dy;
  const along =
    span === 0 ? 0 : ((point.east - from.east) * dx + (point.north - from.north) * dy) / span;
  const share = Math.min(1, Math.max(0, along));
  const at = { east: from.east + dx * share, north: from.north + dy * share };
  return { at, share, far: Math.hypot(point.east - at.east, point.north - at.north) };
}

/** Reads each value as the first one met a hair from it, so rings said first keep their corners. */
function alikeReader(): (value: number) => number {
  const met = new Map<number, number>();
  return (value) => {
    const at = Math.round(value / ON_EDGE_M);
    const known = met.get(at) ?? met.get(at - 1) ?? met.get(at + 1);
    if (known === undefined) met.set(at, value);
    return known ?? value;
  };
}

/** The place of the first corner, west to east, that lies no further west than `east`. */
function firstFrom(westToEast: Ring, east: number): number {
  let low = 0;
  let high = westToEast.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if ((westToEast[middle] as GroundPoint).east < east) low = middle + 1;
    else high = middle;
  }
  return low;
}

/** An edge's first corner, then each corner that lies on the edge between its ends, in order. */
export function throughCorners(
  from: GroundPoint,
  to: GroundPoint,
  westToEast: Ring,
): GroundPoint[] {
  const eastEnd = Math.max(from.east, to.east) + ON_EDGE_M;
  const south = Math.min(from.north, to.north) - ON_EDGE_M;
  const north = Math.max(from.north, to.north) + ON_EDGE_M;
  const on: { corner: GroundPoint; share: number }[] = [];
  let i = firstFrom(westToEast, Math.min(from.east, to.east) - ON_EDGE_M);
  for (; i < westToEast.length; i++) {
    const corner = westToEast[i] as GroundPoint;
    if (corner.east > eastEnd) break;
    if (corner.north < south || corner.north > north) continue;
    const { share, far } = nearestOn(corner, from, to);
    if (far <= ON_EDGE_M && share > 0 && share < 1) on.push({ corner, share });
  }
  return [from, ...on.sort((a, b) => a.share - b.share).map(({ corner }) => corner)];
}

/**
 * Each shape's rings with the corners the shapes share said alike: values a hair apart are one
 * value, and an edge that a corner lies on runs through that corner.
 */
export function withSharedCorners(shapes: readonly (readonly Ring[])[]): SharedCorners {
  const eastOf = alikeReader();
  const northOf = alikeReader();
  const alike = shapes.map((rings) =>
    rings.map((ring) =>
      ring.map(({ east, north }) => ({ east: eastOf(east), north: northOf(north) })),
    ),
  );
  const westToEast = alike.flat(2).sort((a, b) => a.east - b.east);
  const through = alike.map((rings) =>
    rings.map((ring) =>
      ring.flatMap((from, i) =>
        throughCorners(from, ring[(i + 1) % ring.length] as GroundPoint, westToEast),
      ),
    ),
  );
  const ownStraight = alike
    .flat()
    .flatMap((ring) =>
      ring.filter((corner, i) => isStraight(corner, ring.at(i - 1), ring[(i + 1) % ring.length])),
    );
  return { shapes: through, ownStraight };
}

/** Whether a corner stands on the straight line between the corners beside it. */
function isStraight(corner: GroundPoint, before = corner, after = corner): boolean {
  return nearestOn(corner, before, after).far <= ON_EDGE_M;
}

/** A ring without the corners left on a straight side where another shape's corner was. */
export function withoutLeftCorners(ring: Ring, ownStraight: Ring): GroundPoint[] {
  const kept: GroundPoint[] = [];
  ring.forEach((corner, i) => {
    const own = ownStraight.some(
      ({ east, north }) => east === corner.east && north === corner.north,
    );
    if (own || !isStraight(corner, kept.at(-1) ?? ring.at(-1), ring[i + 1] ?? kept[0])) {
      kept.push(corner);
    }
  });
  return kept;
}
