import { MM_PER_M } from '../format/measurement';
import { BAR_PAST_M, barPastIn, ENDS_LEAST_M, endRoomOf } from './frame-ends';
import { NEARER_M } from './panel-faults';
import { clampMakerOf } from './steel-made-by';
import {
  type AtEnds,
  dot3,
  minus3,
  plus3,
  type SteelNote,
  type SteelTable,
  times3,
  type V3,
} from './steel-maker';
import {
  type BothWays,
  bandDeepOf,
  bandWideOf,
  isSideways,
  type SteelBand,
  type SteelRowAsk,
} from './steel-maker-input';
import { STEEL_RAIL_EVERY_M } from './steel-values';

/**
 * What stands past the edges of a table: the panels of the next frame, on the same plane. A bar passes its
 * outer panel by an allowance, and where the next frame's bar comes the other way both stop short of the
 * middle between them.
 */

/** The farthest a rail runs on past its panels: to the next rafter, and a bar's end past that. */
const REACH_M = STEEL_RAIL_EVERY_M.max + BAR_PAST_M;
/** Steel hangs this deep under its panels: a frame that stands higher or lower than that meets none of it. */
const PLANE_M = 0.1;
/** Two tables that pass each other by less than this meet at a corner alone, where no bar runs. */
const CORNER_M = 0.05;
const SAME_M = 1e-6;

/** A band before what stands beside it is known. */
export type BandLaid = Omit<SteelBand, 'clear'>;
/** A stretch on one way of a table: where it starts, and where it ends. */
type Reach = readonly [from: number, to: number];

/** A table's panels as the frame beside it meets them. */
export interface TablePanels {
  readonly lead: string;
  readonly roof: number;
  /** One row alone whose panels lie sideways (`liesAlone`). */
  readonly sideways: boolean;
  /** The outline of each row's each side, on the panels' back. */
  readonly rings: readonly (readonly V3[])[];
  /** A point amid them, and how far from it they reach. */
  readonly amid: V3;
  readonly farM: number;
}

/** A table's panels by the outlines of its rows' sides. */
export function tablePanelsOf(
  table: Pick<TablePanels, 'lead' | 'roof' | 'sideways'>,
  rings: readonly (readonly V3[])[],
): TablePanels {
  const points = rings.flat();
  const amid = times3(
    points.reduce((sum, p) => plus3(sum, p), [0, 0, 0] as V3),
    1 / Math.max(1, points.length),
  );
  const farM = Math.max(0, ...points.map((p) => Math.hypot(p[0] - amid[0], p[1] - amid[1])));
  return { ...table, rings, amid, farM };
}

/** The other tables near enough that a bar of `own` could reach their panels. */
export const tablesNear = (own: TablePanels, all: readonly TablePanels[]): TablePanels[] =>
  all.filter((other) => {
    const [east, north] = [other.amid[0] - own.amid[0], other.amid[1] - own.amid[1]];
    const reach = own.farM + other.farM + REACH_M;
    // Asked of every two tables of a design: the squares, not `Math.hypot`.
    return other.roof === own.roof && other !== own && east * east + north * north <= reach * reach;
  });

/** The part of an outline whose measure on `axis` is between `lo` and `hi`. */
function between(ring: readonly V3[], axis: 0 | 1 | 2, [lo, hi]: Reach): readonly V3[] {
  const cut = (points: readonly V3[], inside: (p: V3) => number) =>
    points.flatMap((p, i) => {
      const q = points[(i + 1) % points.length] as V3;
      const [a, b] = [inside(p), inside(q)];
      const own = a >= 0 ? [p] : [];
      return a * b < 0 ? [...own, plus3(p, times3(minus3(q, p), a / (a - b)))] : own;
    });
  return cut(
    cut(ring, (p) => p[axis] - lo),
    (p) => hi - p[axis],
  );
}

/** Where a band's panels start and end along their table, and up it. */
const reachesOf = (band: BandLaid) => ({
  along: [band.x, band.x + bandWideOf(band)] as const,
  up: [band.s, band.s + bandDeepOf(band)] as const,
});

/** An outline in a table's own ways — along it, up it, out of it: the part on the plane of its panels. */
const onPlane = (table: SteelTable, ring: readonly V3[]): readonly V3[] =>
  between(
    ring.map((p): V3 => {
      const off = minus3(p, table.corner);
      return [dot3(off, table.a), dot3(off, table.u), dot3(off, table.n)];
    }),
    2,
    [-PLANE_M, PLANE_M],
  );

const AXES = { along: 0, up: 1 } as const;
const OTHER = { along: 'up', up: 'along' } as const;

/**
 * How far past each edge of a band, along one way, the outlines beside it stand; below 0, how far one laps it.
 * One that laps it by more than `lapM` is passed by.
 */
function besideBand(
  band: BandLaid,
  way: keyof BothWays,
  rings: readonly (readonly V3[])[],
  lapM: number,
): AtEnds {
  const own = reachesOf(band);
  const [first, last] = own[way];
  const [lo, hi] = own[OTHER[way]];
  let [before, after] = [Infinity, Infinity];
  for (const ring of rings) {
    const cut = between(ring, AXES[OTHER[way]], [lo + CORNER_M, hi - CORNER_M]);
    const places = cut.map((p) => p[AXES[way]]);
    const [least, most] = [Math.min(...places), Math.max(...places)];
    const past = least + most > first + last;
    const gapM = past ? least - last : first - most;
    if (gapM < -lapM) continue;
    if (past) after = Math.min(after, gapM);
    else before = Math.min(before, gapM);
  }
  return [before, after];
}

/**
 * How far the tables near a side stand past each edge of each of its bands, in its own ways; `Infinity` where
 * none do. Two rows with no gap may lap by what their saved places round to; panels that lap a side by more stand
 * past no edge of it: the Panels step marks them. Up the tilt only panels that lie as its own do meet its steel:
 * rails up it run on one height under both.
 */
export function clearOf(
  table: SteelTable,
  bands: readonly BandLaid[],
  near: readonly Pick<TablePanels, 'rings' | 'sideways'>[],
): readonly BothWays[] {
  const met = near.flatMap(({ rings, sideways }) =>
    rings.flatMap((ring) => {
      const on = onPlane(table, ring);
      return on.length === 0 ? [] : [{ on, sideways }];
    }),
  );
  const alone = liesAlone(bands);
  const along = met.map(({ on }) => on);
  const up = met.filter(({ sideways }) => sideways === alone).map(({ on }) => on);
  return bands.map((band) => ({
    along: besideBand(band, 'along', along, NEARER_M),
    up: besideBand(band, 'up', up, NEARER_M),
  }));
}

/** How far past each edge of a side another table's panels stand, whatever way they lie; below 0, how far they lap it. */
export function gapsTo(
  table: SteelTable,
  bands: readonly BandLaid[],
  other: Pick<TablePanels, 'rings'>,
): BothWays {
  const on = other.rings.map((ring) => onPlane(table, ring)).filter((ring) => ring.length > 0);
  const least = (way: keyof BothWays): AtEnds => {
    const ends = bands.map((band) => besideBand(band, way, on, Infinity));
    return [Math.min(...ends.map(([first]) => first)), Math.min(...ends.map(([, last]) => last))];
  };
  return { along: least('along'), up: least('up') };
}

/**
 * The most the steel under some bands may pass their panels at each end (`endRoomOf`): one figure for all of
 * them, the least any has. `run`: the stretch it runs along them, which a hole may end short of their edges.
 */
export function roomOf(
  bands: readonly SteelBand[],
  run: { readonly x0: number; readonly x1: number } = { x0: -Infinity, x1: Infinity },
): BothWays {
  const least = (room: (band: SteelBand) => number) => Math.min(...bands.map(room));
  const short = (band: SteelBand) => {
    const [first, last] = reachesOf(band).along;
    return [Math.max(0, run.x0 - first), Math.max(0, last - run.x1)] as const;
  };
  return {
    along: [
      least((band) => endRoomOf(band.clear.along[0] + short(band)[0])),
      least((band) => endRoomOf(band.clear.along[1] + short(band)[1])),
    ],
    up: [
      least((band) => endRoomOf(band.clear.up[0])),
      least((band) => endRoomOf(band.clear.up[1])),
    ],
  };
}

/** How far bars pass their panels at each end, by the room they have there. */
export const pastOf = ([first, last]: AtEnds): AtEnds => [barPastIn(first), barPastIn(last)];

/** Whether a side's bands are one row alone whose panels lie sideways. */
export const liesAlone = ([one, ...others]: readonly Pick<SteelBand, 'size'>[]): boolean =>
  one !== undefined && others.length === 0 && isSideways(one);

/**
 * The way a table's end clamps stand past its panels; `null` for a frame with none. Rail-less brackets hold a
 * row at its low and its high edge, and so do the short rails under sideways panels.
 */
export function clampWayOf(ask: SteelRowAsk): keyof BothWays | null {
  const maker = clampMakerOf(ask.hold, ask.frame);
  if (maker === null) return null;
  if (ask.frame.ready === 'railless') return 'up';
  const upRails = maker === 'frame' || maker === 'roof';
  return upRails && liesAlone(ask.sides[0]?.bands ?? []) ? 'up' : 'along';
}

/** What a table says where the next one stands too near for an end clamp on each. */
export function nearNotes(ask: SteelRowAsk): SteelNote[] {
  const way = clampWayOf(ask);
  if (way === null) return [];
  const nearM = Math.min(
    ...ask.sides.flatMap(({ bands }) => bands.flatMap(({ clear }) => clear[way])),
  );
  if (nearM > ENDS_LEAST_M - SAME_M) return [];
  return [{ kind: 'ends_near', mm: Math.max(0, Math.round(nearM * MM_PER_M)) }];
}
