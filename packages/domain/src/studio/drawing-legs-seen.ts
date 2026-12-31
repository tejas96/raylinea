import { edgeFrom, lettered, type TapeFrom, tapedTo } from './drawing-legs-from';
import { legGroundOf } from './drawing-legs-ground';
import type { StoodOn } from './drawing-legs-words';
import type { LoadsAsk } from './drawing-loads-facts';
import type { SteelAsked } from './drawing-loads-seen';
import type { TablePlaced } from './drawing-placed';
import { stepOf } from './drawing-steel-boxes';
import type { GroundPoint } from './ground';
import type { LegEnd } from './steel';
import { type SteelCorner, steelCornersOf } from './steel-corners';
import { isSmallFoot } from './steel-faults-feet';
import { blocksUnder } from './steel-feet-blocks';
import { legsOf } from './steel-legs';
import {
  barKindOf,
  legEndOf,
  placesIn,
  plus3,
  pointOf,
  type SteelMade,
  type SteelRowMade,
  spotKindOf,
  times3,
  type V3,
} from './steel-maker';
import { steelAsksOf } from './steel-maker-asks';
import { steelSiteOf } from './steel-maker-site';
import type { SteelBarKind } from './steel-parts';

/** Where the steel meets the roof, by the table: from which corner of it, how far apart, and how high. */

/** A leg, or what holds a rail to a sloped roof. */
export interface FootStood {
  readonly at: GroundPoint;
  /** From the corner of its table, as the tape reads. */
  readonly along: number;
  readonly up: number;
  readonly end: LegEnd | null;
  /** The side of a tent it stands under; 0 on every other table. */
  readonly side: number;
  /** A leg from the floor to its top, from the soil where its block stands in it; `null`: it is no leg. */
  readonly highM: number | null;
}

/** One value of all feet of a table; `null`: none has it; `varies`: they differ. */
export type OfAll = number | null | 'varies';
export interface FeetAlike {
  /** From one to the next along the table, and up it. */
  readonly eachM: OfAll;
  readonly deepM: OfAll;
  /** How high the legs of each of its lines are; `null`: it has no such line. */
  readonly highM: Readonly<Record<LegEnd, OfAll>>;
}

export interface TableStood {
  readonly number: number;
  /** Its roof's place in the design. */
  readonly roof: number;
  readonly on: StoodOn;
  readonly from: TapeFrom;
  /** The one nearest to the corner first. */
  readonly feet: readonly FootStood[];
  readonly alike: FeetAlike;
  /** One stands past the end of the wall that the tape lies along. */
  readonly past: boolean;
}

/** A bar as a crew sees it from above: a purlin over legs, or a rail on a sloped roof. */
export type BarOver = readonly [GroundPoint, GroundPoint];

/** Where every table meets its roof, and what lies over that. */
export interface SteelStood {
  readonly tables: readonly TableStood[];
  /** The numbers of the tables that the legs of another one carry. */
  readonly carried: readonly number[];
  /** The bars over the feet of the tables of one roof, by its place in the design. */
  readonly bars: ReadonlyMap<number, readonly BarOver[]>;
}

/** Lengths this near each other are one length to a crew. */
export const ALIKE_M = 0.01;
/** Feet this near each other across stand on one line, and one this near its line stands on it. */
const LINE_M = 0.1;
const OFF_LINE_M = 0.02;

const isAlike = (all: readonly number[]): boolean => Math.max(...all) - Math.min(...all) <= ALIKE_M;
const middleOf = (all: readonly number[]): number => (Math.max(...all) + Math.min(...all)) / 2;

/** Values that differ by more than a hair, in their order. */
function apart(all: readonly number[]): readonly number[] {
  const out: number[] = [];
  for (const one of [...all].sort((a, b) => a - b))
    if (one - (out.at(-1) ?? Number.NEGATIVE_INFINITY) > LINE_M) out.push(one);
  return out;
}

const gapsOf = (all: readonly number[]): readonly number[] =>
  all.slice(1).map((one, i) => one - (all[i] as number));

const ofAll = (all: readonly number[]): OfAll => {
  if (all.length === 0) return null;
  return isAlike(all) ? middleOf(all) : 'varies';
};

/** Which of these lines a place stands on. */
const lineOf = (lines: readonly number[], at: number): number =>
  lines.findLastIndex((line) => line <= at + LINE_M / 100);

/** The feet from the corner of their table: line by line along it, and up each line. */
function fromItsCorner(feet: readonly FootStood[]): readonly FootStood[] {
  const lines = apart(feet.map(({ along }) => along));
  return [...feet].sort((a, b) => lineOf(lines, a.along) - lineOf(lines, b.along) || a.up - b.up);
}

/** The lines of a table's feet, along it and up it. */
export interface FeetLines {
  readonly along: readonly number[];
  readonly up: readonly number[];
}

/** The lines that all feet of a table stand on, one at each crossing; `null`: a foot stands off its line. */
export function linesOfFeet(feet: readonly Omit<FootStood, 'at'>[]): FeetLines | null {
  const [along, up] = [apart(feet.map((foot) => foot.along)), apart(feet.map((foot) => foot.up))];
  const isOn = (at: number, all: readonly number[]) =>
    all.some((line) => Math.abs(at - line) <= OFF_LINE_M);
  const isWhole =
    feet.length === along.length * up.length &&
    feet.every((foot) => isOn(foot.along, along) && isOn(foot.up, up));
  return isWhole ? { along, up } : null;
}

/** What is alike of all feet of a table: a foot that a hand moved off its line leaves no length alike. */
function feetAlike(feet: readonly Omit<FootStood, 'at'>[]): FeetAlike {
  const lines = linesOfFeet(feet);
  const high = (of: LegEnd) =>
    ofAll(feet.flatMap(({ end, highM }) => (highM !== null && end === of ? [highM] : [])));
  return {
    eachM: lines === null ? 'varies' : ofAll(gapsOf(lines.along)),
    deepM: lines === null ? 'varies' : ofAll(gapsOf(lines.up)),
    highM: { front: high('front'), middle: high('middle'), back: high('back'), top: high('top') },
  };
}

/** Whether a length of a table differs from foot to foot, so that its places stand in a list of their own. */
export const hasVaried = ({ alike }: Pick<TableStood, 'alike'>): boolean =>
  [alike.eachM, alike.deepM, ...Object.values(alike.highM)].includes('varies');

/** The steel where the drawing has its tables: a drawing reads every design on one picture. */
function madeHere(steel: SteelAsked, tables: readonly TablePlaced[]): SteelMade {
  const { made } = steel;
  const rows = new Map(tables.map(({ row }) => [row.id, row]));
  const steps = made.rows.map((row) => ({
    row,
    step: stepOf(steel, row.rows.map((id) => rows.get(id)).find(Boolean)),
  }));
  const moved = steps.filter(({ step: [east, north] }) => east !== 0 || north !== 0);
  if (moved.length === 0) return made;
  const { bars, spots } = made;
  const [from, to, at] = [bars.from.slice(), bars.to.slice(), spots.at.slice()];
  const shift = (
    list: Float32Array,
    [first, end]: SteelRowMade['bars'],
    step: readonly number[],
  ) => {
    for (let i = first * 3; i < end * 3; i++) list[i] = (list[i] as number) + (step[i % 3] ?? 0);
  };
  for (const { row, step } of moved) {
    shift(from, row.bars, step);
    shift(to, row.bars, step);
    shift(at, row.spots, step);
  }
  return { ...made, bars: { ...bars, from, to }, spots: { ...spots, at } };
}

/** The tables of the maker's answer that this app draws, each with its place in the design. */
export function tablesMade({ tables, steel }: Pick<LoadsAsk, 'tables' | 'steel'>) {
  const placed = new Map(tables.map((table) => [table.row.id, table]));
  return steel.made.rows.flatMap((row, i) => {
    const table = row.rows.map((id) => placed.get(id)).find(Boolean);
    return table === undefined || steel.byEngineer.includes(i) ? [] : [{ row, table }];
  });
}

const fromCorner = ({ letter, at, alongWay, inWay, corner }: SteelCorner): TapeFrom => ({
  ...{ letter, at: { east: at[0], north: at[1] }, along: alongWay, up: inWay },
  ...{ of: corner < 0 ? 'person' : 'walls', slope: { along: 1, up: 1 } },
});

type FootFound = Omit<FootStood, 'along' | 'up'>;

const groundOf = ([east, north]: V3): GroundPoint => ({ east, north });

/** What holds the rails of a table: its hooks, feet or clamps, else its short rails, which hold themselves. */
function holdersOf(made: SteelMade, { bars, spots }: SteelRowMade): readonly FootFound[] {
  const small = placesIn(spots)
    .filter((i) => isSmallFoot(spotKindOf(made.spots.kind[i] as number)))
    .map((i) => pointOf(made.spots.at, i));
  const short = placesIn(bars)
    .filter((i) => barKindOf(made.bars.kind[i] as number) === 'short_rail')
    .map((i) => times3(plus3(pointOf(made.bars.from, i), pointOf(made.bars.to, i)), 0.5));
  return (small.length > 0 ? small : short).map((at) => ({
    ...{ at: groundOf(at), end: null, side: 0, highM: null },
  }));
}

const OVER: ReadonlySet<SteelBarKind | null> = new Set<SteelBarKind>([
  'purlin',
  'long',
  'under_rail',
  'roof_rail',
  'short_rail',
]);

/** The bars of a table that lie over its feet. */
const barsOver = ({ bars }: SteelMade, row: SteelRowMade): readonly BarOver[] =>
  placesIn(row.bars)
    .filter((i) => OVER.has(barKindOf(bars.kind[i] as number)))
    .map((i) => [groundOf(pointOf(bars.from, i)), groundOf(pointOf(bars.to, i))]);

function legsFound(
  made: SteelMade,
  row: SteelRowMade,
  under: ReturnType<typeof blocksUnder>,
): readonly FootFound[] {
  const groundAt = legGroundOf(made, row, under);
  return legsOf(made, row).map((leg) => ({
    ...{ at: groundOf(leg.base), side: leg.side, end: legEndOf(leg.end)?.end ?? null },
    highM: leg.top[2] - groundAt(leg),
  }));
}

/** Every table that meets the roof itself, by its number, and what lies over the feet. */
export function steelStood(ask: LoadsAsk): SteelStood {
  const { document, facts, scene, steel } = ask;
  const made = madeHere(steel, ask.tables);
  const own = document.steel;
  const { corners } =
    own === undefined
      ? { corners: [] }
      : steelCornersOf(made, steelSiteOf(document, facts, own), steelAsksOf(document, scene, own));
  const cornerOf = new Map(corners.map((corner) => [corner.row, corner]));
  const letter = lettered(new Set(corners.map((corner) => corner.letter)).size);
  /** A corner of two walls, else the end of the roof. */
  const fromOf = (row: SteelRowMade, table: TablePlaced, feet: readonly FootFound[]) => {
    const corner = cornerOf.get(row.index);
    if (corner !== undefined) return fromCorner(corner);
    const edge = edgeFrom(
      ask,
      table,
      feet.map(({ at }) => at),
    );
    return edge === null ? null : { ...edge, letter: letter(edge.at) };
  };
  const legBars = placesIn([0, made.bars.count]).filter(
    (bar) => barKindOf(made.bars.kind[bar] as number) === 'leg',
  );
  const under = blocksUnder(made, legBars);
  const tables: TableStood[] = [];
  const carried: number[] = [];
  const bars = new Map<number, readonly BarOver[]>();
  for (const { row, table } of tablesMade(ask)) {
    const { number, roof } = table;
    bars.set(roof, [...(bars.get(roof) ?? []), ...barsOver(made, row)]);
    const legs = legsFound(made, row, under);
    const found = legs.length > 0 ? legs : holdersOf(made, row);
    if (found.length === 0 && row.postsOf !== undefined) carried.push(number);
    const from = found.length === 0 ? null : fromOf(row, table, found);
    if (from === null) continue;
    const feet = fromItsCorner(found.map((foot) => ({ ...foot, ...tapedTo(from, foot.at) })));
    tables.push({
      ...{ number, roof, on: legs.length > 0 ? 'legs' : 'holders', from, feet },
      ...{ alike: feetAlike(feet), past: cornerOf.get(row.index)?.past ?? false },
    });
  }
  tables.sort((a, b) => a.number - b.number);
  return { tables, carried: carried.sort((a, b) => a - b), bars };
}
