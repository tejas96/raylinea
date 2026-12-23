import { type GroundPoint, ringBox } from './ground';
import { farFromRing, type Quad, ringsMeet } from './panel-quads';
import { panelSizeOf, type RowLay, rowCorners, rowLayOf } from './panel-rows';
import type { PanelKind, PanelRow } from './panels';

/**
 * Whether a row put down on a flat roof and the rows that stand there keep out of each other's shade at
 * midwinter: seen from the sun neither stands before the other, at any of those hours.
 */

interface Corner extends GroundPoint {
  /** How high it stands over the roof. */
  readonly upM: number;
}

/** A row's table as its shade is read: where it stands, how high, and one plane or a tent's two. */
type Table = Pick<PanelRow, 'at' | 'form' | 'low'>;

const between = (a: GroundPoint, b: GroundPoint): GroundPoint => ({
  east: (a.east + b.east) / 2,
  north: (a.north + b.north) / 2,
});

function planesOf(row: Table, lay: RowLay): readonly (readonly Corner[])[] {
  const [a, b, c, d] = rowCorners(row, lay) as readonly [
    GroundPoint,
    GroundPoint,
    GroundPoint,
    GroundPoint,
  ];
  const low = (at: GroundPoint): Corner => ({ ...at, upM: row.low.metres });
  const high = (at: GroundPoint): Corner => ({ ...at, upM: row.low.metres + lay.riseM });
  if (row.form !== 'tent') return [[low(a), high(b), high(c), low(d)]];
  const top = [high(between(a, b)), high(between(d, c))];
  return [
    [low(a), ...top, low(d)],
    [low(b), ...top, low(c)],
  ];
}

const thrown = ({ east, north, upM }: Corner, by: GroundPoint): GroundPoint => ({
  east: east + by.east * upM,
  north: north + by.north * upM,
});

/** Asked of a row put down among the rows that stand. */
export interface WinterShade {
  /** It shades one of them, or one shades it. */
  readonly meets: (row: Table, lay: RowLay) => boolean;
  /** A row in front takes its sun. */
  readonly isShaded: (row: Table, lay: RowLay) => boolean;
}

/** A table's planes as the sun of one throw sees them. */
const thrownBy = (planes: readonly (readonly Corner[])[], by: GroundPoint): readonly Quad[] =>
  planes.map((plane) => plane.map((at) => thrown(at, by)));

/** The same by every throw, worked out when first asked for. */
function shadesOf(planes: readonly (readonly Corner[])[], throws: readonly GroundPoint[]) {
  let shades: readonly (readonly Quad[])[] | null = null;
  return () => {
    shades ??= throws.map((by) => thrownBy(planes, by));
    return shades;
  };
}

/** `throws`: where a metre of height throws its shade, straight back first, then at each hour read. */
export function winterShadeAmong(
  throws: readonly GroundPoint[],
  rows: readonly PanelRow[],
  kinds: readonly PanelKind[],
): WinterShade {
  const longest = Math.max(0, ...throws.map(({ east, north }) => Math.hypot(east, north)));
  const standing = rows.flatMap((row) => {
    const spec = kinds.find(({ id }) => id === row.kind)?.spec;
    const size = spec === undefined ? null : panelSizeOf(spec, row.way);
    if (size === null) return [];
    const lay = rowLayOf(row, size);
    const ring = rowCorners(row, lay);
    return [
      {
        at: row.at,
        ring,
        box: ringBox(ring),
        ...heightsOf(row, lay),
        shades: shadesOf(planesOf(row, lay), throws),
      },
    ];
  });
  /** The rows near enough to a row to shade it, or stand in its shade. */
  const nearTo = (row: Table, lay: RowLay) => {
    const { at } = row;
    const own = heightsOf(row, lay);
    const halfM = Math.hypot(lay.wideM, lay.deepM) / 2;
    return standing.filter((each) => {
      const reachM = halfM + longest * Math.max(own.highM - each.lowM, each.highM - own.lowM);
      const { west, east, south, north } = each.box;
      // Its box first: a wide roof holds many rows.
      if (at.east < west - reachM || at.east > east + reachM) return false;
      if (at.north < south - reachM || at.north > north + reachM) return false;
      return farFromRing(at, each.ring) < reachM;
    });
  };
  const meetsAny = (row: Table, lay: RowLay, near: ReturnType<typeof nearTo>): boolean => {
    if (near.length === 0) return false;
    const planes = planesOf(row, lay);
    return throws.some((by, i) => {
      const own = thrownBy(planes, by);
      return near.some((each) =>
        each.shades()[i]?.some((other) => own.some((plane) => ringsMeet(plane, other))),
      );
    });
  };
  const [back = { east: 0, north: 0 }] = throws;
  return {
    meets: (row, lay) => meetsAny(row, lay, nearTo(row, lay)),
    isShaded: (row, lay) => {
      const inFront = nearTo(row, lay).filter(
        ({ at }) =>
          (at.east - row.at.east) * back.east + (at.north - row.at.north) * back.north < 0,
      );
      return meetsAny(row, lay, inFront);
    },
  };
}

/** How high a table's low and high edges stand over the roof. */
const heightsOf = ({ low }: Table, { riseM }: RowLay) => ({
  lowM: low.metres,
  highM: low.metres + riseM,
});
