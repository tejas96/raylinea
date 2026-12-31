import type { SteelSize } from './steel';
import type { SteelBoltMade } from './steel-bolt-fit';
import { besideOf } from './steel-holes-beside';
import {
  barKindOf,
  barSizeKey,
  boltAt,
  cross3,
  dot3,
  length3,
  minus3,
  placeKeyOf,
  placesIn,
  plus3,
  pointOf,
  type SteelMade,
  type SteelRowMade,
  sizeAt,
  spotBoltKey,
  spotCodeOf,
  times3,
  unit3,
  type V3,
} from './steel-maker';
import { STEEL_LEG_KINDS, type SteelBarKind } from './steel-parts';

/** What stands at a joint of a table: the bars that meet there, and the bolts that hold them. */

/** So many bolts of one size in one joint. */
export interface JointBolts {
  readonly bolt: SteelBoltMade;
  readonly n: number;
}

/** A bar of a joint. */
export interface JointBar {
  readonly bar: number;
  readonly kind: SteelBarKind;
  readonly size: SteelSize | undefined;
  /** From the joint to the nearest place of its middle line. */
  readonly off: V3;
}

/** From where a person looks at a joint: its middle, and what is right and up on the paper. */
export interface JointView {
  readonly at: V3;
  readonly right: V3;
  readonly up: V3;
}

/** A table, with what stands beside a place in it. */
export interface TableParts {
  readonly made: SteelMade;
  readonly row: SteelRowMade;
  /** The bars that run past a place, the nearest first. */
  readonly barsAt: (at: V3) => readonly JointBar[];
  /** The small parts at the place of a leg that small part `spot` is at. */
  readonly spotsAt: (spot: number) => readonly number[];
  /** The bolt of a brace that ends at a place. */
  readonly braceAt: (at: V3) => JointBolts | null;
}

/** A bar farther than this from a joint is none of it, in metres. */
const NEAR_M = 0.12;
/** A brace ends in a cleat when its bolt is as near as this, in metres. */
const END_M = 0.05;
const BRACE_BOLT = spotCodeOf('brace_bolt');

/** From a place to the middle line of a bar, within its ends. */
function offBar({ bars }: SteelMade, bar: number, at: V3): V3 {
  const [from, to] = [pointOf(bars.from, bar), pointOf(bars.to, bar)];
  const way = minus3(to, from);
  const share = Math.min(1, Math.max(0, dot3(minus3(at, from), way) / (dot3(way, way) || 1)));
  return minus3(plus3(from, times3(way, share)), at);
}

export function tableParts(made: SteelMade, row: SteelRowMade): TableParts {
  const { bars, spots } = made;
  // The knees of a pergola's posts reach the purlins of each row that stands on them.
  const carried = made.rows.filter(
    ({ postsOf }) => postsOf !== undefined && postsOf === row.rows[0],
  );
  const near = besideOf(
    [row, ...carried]
      .flatMap((own) => placesIn(own.bars))
      .map((i) => ({ i, ends: [pointOf(bars.from, i), pointOf(bars.to, i)] })),
  );
  const braced = besideOf(
    placesIn(row.spots)
      .filter((i) => spots.kind[i] === BRACE_BOLT)
      .map((i) => ({ i, ends: [pointOf(spots.at, i), pointOf(spots.at, i)] })),
  );
  const places = new Map<string, number[]>();
  for (const spot of placesIn(row.spots)) {
    const key = placeKeyOf(spots, spot);
    const had = places.get(key);
    if (had === undefined) places.set(key, [spot]);
    else had.push(spot);
  }
  return {
    ...{ made, row },
    barsAt: (at) =>
      near([at, at])
        .map((bar) => ({ bar, off: offBar(made, bar, at) }))
        .filter(({ off }) => length3(off) < NEAR_M)
        .sort((a, b) => length3(a.off) - length3(b.off))
        .flatMap(({ bar, off }): readonly JointBar[] => {
          const kind = barKindOf(bars.kind[bar] as number);
          const size = sizeAt(made, barSizeKey(bars, bar));
          return kind === null ? [] : [{ bar, kind, size, off }];
        }),
    spotsAt: (spot) => places.get(placeKeyOf(spots, spot)) ?? [],
    braceAt: (at) => {
      const own = braced([at, at]).find((i) => length3(minus3(pointOf(spots.at, i), at)) < END_M);
      const bolt = own === undefined ? undefined : boltAt(made, spotBoltKey(spots, own));
      return bolt === undefined ? null : { bolt, n: bolt.n };
    },
  };
}

const BRACES: readonly SteelBarKind[] = ['brace', 'cross', 'knee'];
export const isBrace = ({ kind }: JointBar): boolean => BRACES.includes(kind);

export const isLeg = ({ kind }: JointBar): boolean => STEEL_LEG_KINDS.includes(kind);

/** The bolts of one kind at the place of a leg; `null`: none. */
export function boltsAt(
  { made, spotsAt }: TableParts,
  spot: number,
  is: (other: number) => boolean,
): JointBolts | null {
  const own = spotsAt(spot).filter(is);
  const bolt = own[0] === undefined ? undefined : boltAt(made, spotBoltKey(made.spots, own[0]));
  return bolt === undefined ? null : { bolt, n: own.length };
}

/** The bolts that one small part comes with. */
export function boltsOf({ made }: TableParts, spot: number): JointBolts | null {
  const bolt = boltAt(made, spotBoltKey(made.spots, spot));
  return bolt === undefined ? null : { bolt, n: bolt.n };
}

/** Looked at from where its bolts go in: `out` is the way that they run, and `up` as near to the top as that lets it. */
export function faceOn(at: V3, out: V3, up: V3): JointView {
  const square = unit3(minus3(up, times3(out, dot3(up, out))));
  const top = square[2] < 0 ? times3(square, -1) : square;
  return { at, right: unit3(cross3(top, out)), up: top };
}

/** As a small part lies: along it to the right, its top up. */
export const asItLies = ({ spots }: SteelMade, spot: number): JointView => ({
  at: pointOf(spots.at, spot),
  right: unit3(pointOf(spots.along, spot)),
  up: unit3(pointOf(spots.up, spot)),
});
