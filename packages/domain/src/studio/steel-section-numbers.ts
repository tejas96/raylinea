import type { SteelSize } from './steel-frame';
import { type OutlinePoint, sectionOutlineOf } from './steel-outline';

/**
 * What a section is worth against a load, worked out from its true outline, in millimetres: an engineer's program asks
 * for it where its own tables do not have the section.
 */
export interface SectionNumbers {
  readonly areaMm2: number;
  /** Its middle by weight, from the middle of its outline: across its width, and up its height. */
  readonly middleMm: OutlinePoint;
  /** How far its own strong and weak ways are turned from its height, toward its width: only a Z and an angle are. */
  readonly turnRad: number;
  /** Against a bend up its height, and against one across it, about its own ways. */
  readonly highMm4: number;
  readonly wideMm4: number;
  readonly twistMm4: number;
  /** What of it carries a shear up its height, and across it. */
  readonly shearHighMm2: number;
  readonly shearWideMm2: number;
  /** From the middle by weight to its farthest edge, up its height and across it. */
  readonly edgeHighMm: number;
  readonly edgeWideMm: number;
}

type Edge = readonly [OutlinePoint, OutlinePoint];

const edgesOf = (ring: readonly OutlinePoint[]): readonly Edge[] =>
  ring.map((at, i) => [at, ring[(i + 1) % ring.length] as OutlinePoint]);

/** Some value of each edge, added up. */
const added = (edges: readonly Edge[], of: (a: OutlinePoint, b: OutlinePoint) => number): number =>
  edges.reduce((sum, [a, b]) => sum + of(a, b), 0);

/** Twice the ground between an edge and the middle: a hole runs the other way round, so it takes away. */
const cross = ([x0, y0]: OutlinePoint, [x1, y1]: OutlinePoint): number => x0 * y1 - x1 * y0;

/** An outline that is alike on both sides has no turn: less than this of its own worth is the rounding. */
const EVEN = 1e-6;

export function sectionNumbersOf(
  size: Pick<SteelSize, 'shape' | 'h' | 'b' | 't' | 'lip'>,
): SectionNumbers {
  const { outer, holes } = sectionOutlineOf(size);
  const edges = [outer, ...holes].flatMap(edgesOf);
  const area = added(edges, cross) / 2;
  const middle: OutlinePoint = [
    added(edges, (a, b) => (a[0] + b[0]) * cross(a, b)) / (6 * area),
    added(edges, (a, b) => (a[1] + b[1]) * cross(a, b)) / (6 * area),
  ];
  const square = (axis: 0 | 1) =>
    added(edges, (a, b) => (a[axis] ** 2 + a[axis] * b[axis] + b[axis] ** 2) * cross(a, b)) / 12 -
    area * middle[axis] ** 2;
  const [high, wide] = [square(1), square(0)];
  const both =
    added(
      edges,
      ([x0, y0], [x1, y1]) =>
        (x0 * y1 + 2 * x0 * y0 + 2 * x1 * y1 + x1 * y0) * cross([x0, y0], [x1, y1]),
    ) /
      24 -
    area * middle[0] * middle[1];
  const even = Math.abs(both) < EVEN * (high + wide);
  // To the nearer of its two ways, so its height stays its height.
  const turnRad = even
    ? 0
    : Math.atan2(2 * both * Math.sign(high - wide || 1), Math.abs(high - wide)) / 2;
  const [sin, cos] = [Math.sin(turnRad), Math.cos(turnRad)];
  const own = ([x, y]: OutlinePoint): OutlinePoint => {
    const [right, up] = [x - middle[0], y - middle[1]];
    return [right * cos - up * sin, right * sin + up * cos];
  };
  const seen = outer.map(own);
  /** Each wall has two long edges, so half of what they run one way, by how thick it is, is the wall. */
  const shear = (axis: 0 | 1) =>
    (size.t / 2) *
    added(edges, (a, b) => {
      const [p, q] = [own(a), own(b)];
      const long = Math.hypot(q[0] - p[0], q[1] - p[1]);
      return long === 0 ? 0 : (q[axis] - p[axis]) ** 2 / long;
    });
  return {
    ...{ areaMm2: area, middleMm: middle, turnRad },
    highMm4: high * cos ** 2 + wide * sin ** 2 + 2 * both * sin * cos,
    wideMm4: wide * cos ** 2 + high * sin ** 2 - 2 * both * sin * cos,
    // An open thin wall: a closed one is named by its sizes, and the program works its own out.
    twistMm4: (area * size.t ** 2) / 3,
    ...{ shearHighMm2: shear(1), shearWideMm2: shear(0) },
    edgeHighMm: Math.max(...seen.map(([, up]) => Math.abs(up))),
    edgeWideMm: Math.max(...seen.map(([right]) => Math.abs(right))),
  };
}
