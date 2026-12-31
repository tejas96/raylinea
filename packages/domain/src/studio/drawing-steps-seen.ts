import { type TableKind, tablesSeen } from './drawing-ga-seen';
import type { LoadsAsk } from './drawing-loads-facts';
import { eachOnce, type ShopSeen } from './drawing-shop';
import { isZinced, tablesWaiting } from './drawing-shop-notes';
import { type BarMarks, barsUp, markedBars, type PieceUp, spotsUp } from './drawing-steps-parts';
import type { CrewStep } from './drawing-steps-words';
import type { SteelFoot } from './steel';
import {
  type PurlinSides,
  purlinSidesOf,
  STEEL_BUILD_STEPS,
  type SteelBuildDoes,
  type SteelBuildStep,
  type SteelBuildTightens,
} from './steel-build';
import { buildDoesOf } from './steel-build-does';
import { heldAt, jointPartsOf, tightensOf } from './steel-build-joints';
import { buildPlaceOf, buildStepsOf } from './steel-build-order';
import { drilledByMaker } from './steel-holes';
import { steelKept } from './steel-kept';
import type { SteelList } from './steel-list';
import { type JointTallies, jointBolts, jointsListed } from './steel-list-bolts';
import { feetOf, tally } from './steel-list-feet';
import {
  barKindOf,
  barSizeKey,
  footAt,
  placesIn,
  pointOf,
  type SteelMade,
  type SteelSpotKind,
  sizeAt,
  spotFootKey,
  spotKindOf,
  type V3,
} from './steel-maker';
import type { SteelPartLine } from './steel-parts';
import { steelBoltName } from './steel-section-name';

/** How one table is built: the kind that a design has the most of, step by step, with all that each step takes. */

/** Bolts of one size and grade, and one torque. */
export interface BoltUp {
  readonly name: string;
  readonly d: number;
  readonly n: number;
  readonly nm: number | null;
}

export interface StepUp {
  readonly step: CrewStep;
  readonly pieces: readonly PieceUp[];
  readonly parts: readonly SteelPartLine[];
  readonly bolts: readonly BoltUp[];
  readonly does: readonly SteelBuildDoes[];
}

/** The feet of its legs: on J-bolts cast in a block, or on anchors in the slab. */
export interface FootUp extends BoltUp {
  readonly cast: boolean;
}

export interface TableBuilt {
  readonly kind: TableKind;
  /** The other kinds of table; `alike`: built in the same steps, of other parts. */
  readonly others: readonly { readonly kind: TableKind; readonly alike: boolean }[];
  /** The tables whose steel an engineer draws, those with one joint that waits for one, and those with no steel yet. */
  readonly byEngineer: readonly number[];
  readonly waiting: readonly number[];
  readonly bare: readonly number[];
  /** The bars of every kind of table by their marks, those of this one too; none where all tables are alike. */
  readonly every: readonly { readonly kind: TableKind; readonly pieces: readonly PieceUp[] }[];
  readonly steps: readonly StepUp[];
  readonly feet: readonly FootUp[];
  /** The legs that stand on base plates, by what holds the plate. */
  readonly standing: readonly { readonly cast: boolean; readonly legs: number }[];
  readonly tightens: readonly SteelBuildTightens[];
  readonly sides: PurlinSides | null;
  /** Where its clamps and its earth points stand, as its boxes have them. */
  readonly clamps: readonly V3[];
  readonly earths: readonly V3[];
  /** Its frame comes as its maker's kit. */
  readonly kit: boolean;
  /** Whether some of its bars take zinc. */
  readonly isZinced: boolean;
  /** The bars that hold a block to the slab; `null`: its blocks have none. */
  readonly tie: NonNullable<SteelFoot['bars']> | null;
  /** Whether somebody said how many weights its frame has; `null`: it stands on none. */
  readonly weighed: boolean | null;
}

export type StepsAsk = Pick<LoadsAsk, 'document' | 'scene' | 'tables' | 'steel' | 'concrete'>;

const CLAMPS: readonly (SteelSpotKind | null)[] = ['mid', 'end'];

/** The bolts, their sleeves and washers, and the feet of a table, as the list of the steel counts them. */
function listOf(made: SteelMade, { frames, joints }: ShopSeen) {
  const tallies: JointTallies = { bolts: tally(), sleeves: tally(), washers: tally() };
  for (const row of made.rows) {
    const frame = frames.find(({ id }) => id === row.frame);
    if (frame !== undefined) jointBolts(made, row, { frame }, tallies);
  }
  return { ...jointsListed(tallies, joints), ...feetOf(made) };
}
type TableList = ReturnType<typeof listOf>;

/** The bolts of a step, those of one size and torque together. */
function boltsUp({ bolts }: Pick<SteelList, 'bolts'>, step: SteelBuildStep): readonly BoltUp[] {
  const same = tally<Omit<BoltUp, 'n'>>();
  for (const { bolt, n } of heldAt(bolts, step)) {
    const { d, torqueNm: nm } = bolt;
    const name = steelBoltName(bolt);
    same.add(`${name}|${nm}`, { name, d, nm }, n);
  }
  return same.list();
}

/** What a leg's plate stands on, by its J-bolts and its anchors. */
const feetUp = ({ anchors }: TableList): readonly FootUp[] =>
  anchors.map(({ bolt, cast, n }) => ({
    ...{ name: steelBoltName(bolt), d: bolt.d, nm: bolt.torqueNm, cast, n },
  }));

const NOTHING_UP = { pieces: [], parts: [], bolts: [], does: [] } as const;

/** The steel of one table of a kind. */
const madeOf = ({ made }: Pick<ShopSeen, 'made'>, { rows }: TableKind): SteelMade =>
  steelKept(made, undefined, undefined, rows);

/** The feet that a table's legs stand on, by their kinds. */
const feetUnder = ({ spots, feet }: SteelMade): readonly SteelFoot[] =>
  eachOnce(
    placesIn([0, spots.count]).flatMap((i) => footAt({ feet }, spotFootKey(spots, i)) ?? []),
  );

type OfOne = Omit<TableBuilt, 'others' | 'byEngineer' | 'waiting' | 'bare' | 'every'>;

/** One kind of table, step by step. */
function builtOf(ask: StepsAsk, shop: ShopSeen, kind: TableKind, marked: BarMarks): OfOne {
  const made = madeOf(shop, kind);
  const list = listOf(made, shop);
  const bars = barsUp(made, shop.made, kind.rows, marked);
  const spots = spotsUp(made, ask);
  const steps = buildStepsOf(made).map((step): StepUp => {
    const at = buildPlaceOf(step);
    const parts = spots(at).filter(({ part }) => part !== 'earth');
    const own = bars.plain.filter((one) => one.at === at).map(({ line }) => line);
    return {
      step,
      pieces: bars.pieces.filter((one) => one.at === at),
      parts: [...own, ...parts, ...jointPartsOf(list, step).filter(({ part }) => part !== 'bolt')],
      bolts: boltsUp(list, step),
      does: buildDoesOf(made, step),
    };
  });
  const earths = spots(buildPlaceOf('clamps')).filter(({ part }) => part === 'earth');
  const placesOf = (is: (kind: SteelSpotKind | null) => boolean) =>
    placesIn([0, made.spots.count])
      .filter((i) => is(spotKindOf(made.spots.kind[i] as number)))
      .map((i) => kind.put(pointOf(made.spots.at, i)));
  const purlins = placesIn([0, made.bars.count]).flatMap((i) => {
    const isPurlin = barKindOf(made.bars.kind[i] as number) === 'purlin';
    return isPurlin ? (sizeAt(made, barSizeKey(made.bars, i))?.shape ?? []) : [];
  });
  const standing = [true, false].map((cast) => ({
    cast,
    legs: list.plates.reduce((sum, plate) => sum + (plate.cast === cast ? plate.n : 0), 0),
  }));
  const frames = shop.frames.filter(({ id }) => made.rows.some(({ frame }) => frame === id));
  const weights = frames.filter(({ ready }) => ready === 'weights');
  return {
    kind,
    steps: [
      ...steps.filter(
        ({ step, parts, pieces, bolts }) =>
          step === 'panels' || parts.length + pieces.length + bolts.length > 0,
      ),
      { step: 'earth', ...NOTHING_UP, parts: earths },
      { step: 'check', ...NOTHING_UP },
    ],
    feet: feetUp(list),
    standing: standing.filter(({ legs }) => legs > 0),
    tightens: STEEL_BUILD_STEPS.flatMap((step) => tightensOf(list, step)),
    sides: purlinSidesOf(purlins),
    clamps: placesOf((one) => CLAMPS.includes(one)),
    earths: placesOf((one) => one === 'earth'),
    kit: frames.some(drilledByMaker),
    isZinced: isZinced(made),
    tie: feetUnder(made).find(({ kind: foot }) => foot === 'tied')?.bars ?? null,
    weighed: weights.length === 0 ? null : weights.every(({ ballast }) => ballast !== null),
  };
}

/** How the kind of table is built that a design has the most of; `null` where the maker made no table. */
export function tableBuilt(ask: StepsAsk, shop: ShopSeen): TableBuilt | null {
  const { kinds, byEngineer, bare } = tablesSeen(ask);
  const most = Math.max(0, ...kinds.map(({ frames }) => frames));
  const kind = kinds.find(({ frames }) => frames === most);
  if (kind === undefined) return null;
  const stepsOf = (one: TableKind) => buildStepsOf(madeOf(shop, one)).join('|');
  const own = stepsOf(kind);
  const marked = markedBars(shop);
  return {
    ...builtOf(ask, shop, kind, marked),
    others: kinds.flatMap((one) =>
      one === kind ? [] : [{ kind: one, alike: stepsOf(one) === own }],
    ),
    ...{ byEngineer, bare },
    waiting: tablesWaiting(ask, shop).filter((number) => !byEngineer.includes(number)),
    every:
      kinds.length === 1
        ? []
        : kinds.map((one) => ({
            kind: one,
            pieces: barsUp(madeOf(shop, one), shop.made, one.rows, marked).pieces,
          })),
  };
}
