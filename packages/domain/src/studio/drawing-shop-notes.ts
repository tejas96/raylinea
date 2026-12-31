import type { SteelCoat } from '../format/steel-facts';
import { tablesSeen } from './drawing-ga-seen';
import type { LoadsAsk } from './drawing-loads-facts';
import { eachOnce, type ShopSeen } from './drawing-shop';
import type { DrawingWords } from './drawing-words';
import { drilledByMaker } from './steel-holes';
import { barSizeKey, placesIn, type SteelMade, type SteelRowMade, sizeAt } from './steel-maker';
import { LYING_RAILS } from './steel-maker-kinds';
import type { SteelBarKind } from './steel-parts';
import type { PieceMark } from './steel-piece-marks';
import type { SteelNote } from './steel-said';

/** What a workshop reads of some pieces by their marks: their zinc, why some have no hole here, and which wait for an engineer. */

/** So many marks one behind the other are named by the first and the last of them. */
const RUN = 4;

/** Some marks by their names, in the order of the list of pieces. */
export function namesOf(
  marks: readonly PieceMark[],
  { marks: all }: Pick<ShopSeen, 'marks'>,
  { steel }: DrawingWords,
): string {
  const place = new Map(all.map((mark, i) => [mark, i]));
  const isNext = (mark: PieceMark, last: PieceMark | undefined) =>
    last !== undefined &&
    place.get(mark) === (place.get(last) ?? -1) + 1 &&
    mark.name[0] === last.name[0];
  const runs: PieceMark[][] = [];
  for (const mark of marks) {
    const run = runs.at(-1);
    if (run !== undefined && isNext(mark, run.at(-1))) run.push(mark);
    else runs.push([mark]);
  }
  return runs
    .flatMap((run) => {
      const [first, last] = [run[0], run.at(-1)];
      return run.length < RUN || first === undefined || last === undefined
        ? run.map(({ name }) => name)
        : [steel.holes.notes.run(first.name, last.name)];
    })
    .join(', ');
}

/** The table that each bar is of, by the bar's place. */
function rowsOf({ made }: Pick<ShopSeen, 'made'>): (bar: number) => SteelRowMade | undefined {
  const of = new Map(made.rows.flatMap((row) => placesIn(row.bars).map((bar) => [bar, row])));
  return (bar) => of.get(bar);
}

/** One thing that is said of the steel; where another part of it is told another, each with the names it is said of. */
export function saidOfSome<T>(
  groups: readonly (readonly [value: T, names: string])[],
  says: (value: T) => string,
  { steel }: DrawingWords,
): readonly string[] {
  return groups.length === 1
    ? groups.map(([value]) => says(value))
    : groups.map(([value, names]) => steel.holes.notes.of(names, says(value)));
}

/** Whether some of its bars are of steel, which takes zinc; a rail of aluminium takes none. */
export const isZinced = (made: SteelMade): boolean =>
  placesIn([0, made.bars.count]).some(
    (bar) => sizeAt(made, barSizeKey(made.bars, bar))?.mat === 'steel',
  );

/** How the pieces get their zinc; a rail of aluminium takes none. */
export function coatNotes(shop: ShopSeen, words: DrawingWords): readonly string[] {
  const { made, frames, marks } = shop;
  const rowOf = rowsOf(shop);
  const coats = new Map(frames.map(({ id, coat }) => [id, coat]));
  const by = new Map<SteelCoat, PieceMark[]>();
  for (const mark of marks) {
    if (sizeAt(made, mark.size)?.mat !== 'steel') continue;
    const own = mark.bars.flatMap((bar) => {
      const row = rowOf(bar);
      return (row === undefined ? undefined : coats.get(row.frame)) ?? [];
    });
    for (const coat of eachOnce(own)) by.set(coat, [...(by.get(coat) ?? []), mark]);
  }
  return saidOfSome(
    [...by].map(([coat, own]) => [coat, namesOf(own, shop, words)] as const),
    (coat) => words.steel.holes.notes.coat[coat],
    words,
  );
}

type ByEngineer = Extract<SteelNote, { kind: 'engineer' }>;
type EngineerWhy = ByEngineer['why'];

/** The tables with a joint that the maker could not make, for one of these reasons, or with no steel of its own. */
export function tablesWaiting(
  { steel, tables }: Pick<LoadsAsk, 'steel' | 'tables'>,
  { made }: Pick<ShopSeen, 'made'>,
  is: (note: ByEngineer) => boolean = () => true,
): readonly number[] {
  return made.rows.flatMap((row, i) => {
    const waits =
      steel.byEngineer.includes(i) ||
      row.notes.some((note) => note.kind === 'engineer' && is(note));
    return waits
      ? tables.flatMap((table) => (row.rows.includes(table.row.id) ? [table.number] : []))
      : [];
  });
}

/** The tables that have no steel yet. */
export const bareTables = (ask: Parameters<typeof tablesSeen>[0]): readonly number[] =>
  tablesSeen(ask).bare;

/** The joints that an engineer draws, and the parts that such a joint is of: nobody here knows its holes. */
const DRAWN: Readonly<Partial<Record<EngineerWhy, readonly SteelBarKind[]>>> = {
  tilted: ['leg', 'rafter', 'long'],
  cleat: ['rafter', 'long', 'purlin', 'knee'],
  join: ['purlin', 'long', 'rail', 'base'],
  beams: ['post'],
};

/** The pieces with a joint that an engineer draws. */
export function drawnMarks(shop: ShopSeen): readonly PieceMark[] {
  const { made, marks } = shop;
  const drawn = new Map(
    made.rows.map((row) => [
      row,
      new Set(
        row.notes.flatMap((note) => (note.kind === 'engineer' ? (DRAWN[note.why] ?? []) : [])),
      ),
    ]),
  );
  if ([...drawn.values()].every(({ size }) => size === 0)) return [];
  const rowOf = rowsOf(shop);
  return marks.filter(({ bars, kinds }) =>
    bars.some((bar) => {
      const row = rowOf(bar);
      const parts = row === undefined ? undefined : drawn.get(row);
      return parts !== undefined && kinds.some((kind) => parts.has(kind));
    }),
  );
}

export const drawnNote = (
  marks: readonly PieceMark[],
  shop: ShopSeen,
  words: DrawingWords,
): readonly string[] =>
  marks.length === 0 ? [] : [words.steel.holes.notes.byEngineer(namesOf(marks, shop, words))];

const NO_HOLE = ['bare', 'rails', 'byMaker'] as const;

/** The pieces with no hole here, by why they have none; one that stands in two kinds of table may have two reasons. */
export function bareNotes(shop: ShopSeen, words: DrawingWords): readonly string[] {
  const { made, frames, marks } = shop;
  const { notes } = words.steel.holes;
  const byMaker = new Set(frames.filter(drilledByMaker).map(({ id }) => id));
  const rowOf = rowsOf(shop);
  const whyOf = (bar: number): (typeof NO_HOLE)[number] => {
    const row = rowOf(bar);
    if (row !== undefined && byMaker.has(row.frame)) return 'byMaker';
    return LYING_RAILS.has(made.bars.kind[bar] ?? -1) ? 'rails' : 'bare';
  };
  const waits = new Set(drawnMarks(shop));
  const bare = marks
    .filter((mark) => mark.holes.length === 0 && !waits.has(mark))
    .map((mark) => ({ mark, why: new Set(mark.bars.map(whyOf)) }));
  return NO_HOLE.flatMap((why) => {
    const own = bare.filter((each) => each.why.has(why)).map(({ mark }) => mark);
    return own.length === 0 ? [] : [notes[why](namesOf(own, shop, words))];
  });
}
