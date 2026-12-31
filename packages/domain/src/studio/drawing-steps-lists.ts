import { DRAWING_COLUMN } from './drawing-frame';
import type { TableKind } from './drawing-ga-seen';
import { tablesSaid } from './drawing-loads-plan';
import type { TableBuilt } from './drawing-steps-seen';
import type { StepsHead } from './drawing-steps-words';
import { type Block, type Fact, factsBlock, type Grid, notesBlock } from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import { SMALL_FEET } from './steel-faults-feet';
import { barKindOf, placesIn, type SteelMade, type SteelSpotKind, spotKindOf } from './steel-maker';
import type { SteelBarKind } from './steel-parts';

/** What stands beside the assembly steps: the parts of every kind of table, the bolts, and what a crew brings. */

/** What each column counts. */
const COUNTED: readonly (readonly [
  Exclude<StepsHead, 'table'>,
  readonly (SteelBarKind | SteelSpotKind)[],
])[] = [
  ['legs', ['leg', 'post']],
  ['rafters', ['rafter', 'beam']],
  ['purlins', ['purlin', 'long', 'rail']],
  ['rails', ['roof_rail', 'short_rail', 'under_rail']],
  ['feet', [...SMALL_FEET]],
  ['braces', ['brace', 'cross', 'knee']],
  ['mid', ['mid']],
  ['end', ['end']],
];

/** How many of each part one table of a kind has. */
function countsOf(made: SteelMade, { rows }: TableKind): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();
  const add = (kind: string | null) => {
    if (kind !== null) counts.set(kind, (counts.get(kind) ?? 0) + 1);
  };
  for (const { bars, spots } of rows) {
    for (const i of placesIn(bars)) add(barKindOf(made.bars.kind[i] as number));
    for (const i of placesIn(spots)) add(spotKindOf(made.spots.kind[i] as number));
  }
  return counts;
}

/** Every kind of table by the numbers of its tables, with its parts. */
export function eachGrid(built: TableBuilt, made: SteelMade, words: DrawingWords): Grid {
  const { each } = words.steel.steps;
  const kinds = [built.kind, ...built.others.map(({ kind }) => kind)].sort(
    (a, b) => (a.numbers[0] ?? 0) - (b.numbers[0] ?? 0),
  );
  const rows = kinds.map((kind) => {
    const counts = countsOf(made, kind);
    const many = COUNTED.map(([, of]) => of.reduce((sum, one) => sum + (counts.get(one) ?? 0), 0));
    return { said: tablesSaid(kind.numbers, words), many };
  });
  const shown = COUNTED.map((_, i) => i).filter((i) => rows.some(({ many }) => (many[i] ?? 0) > 0));
  return {
    title: each.title,
    columns: [
      { head: each.heads.table, share: 1.3, side: 'start', bold: true },
      ...shown.map((i) => ({
        head: each.heads[COUNTED[i]?.[0] ?? 'legs'],
        ...{ share: 1, side: 'end' as const },
      })),
    ],
    rows: rows.map(({ said, many }) => [
      said,
      ...shown.map((i) => ((n) => (n === 0 ? words.none : words.count(n)))(many[i] ?? 0)),
    ]),
  };
}

/** The bars of every kind of table by their marks, a list for each kind. */
export const everyGrids = ({ every }: TableBuilt, words: DrawingWords): readonly Grid[] => {
  const { bars } = words.steel.steps;
  return every.map(({ kind, pieces }) => ({
    title: bars.title(tablesSaid(kind.numbers, words)),
    columns: [
      { head: bars.mark, share: 0.8, side: 'start', bold: true },
      { head: bars.part, share: 1.9, side: 'start' },
      { head: bars.mm, share: 0.9, side: 'end' },
      { head: bars.nos, share: 0.6, side: 'end', bold: true },
    ],
    rows: pieces.map(({ mark, kind: part, end, mm, n }) => [
      mark,
      bars.of(part, end),
      words.count(mm),
      words.count(n),
    ]),
  }));
};

/** Each bolt with what it holds and how far it is turned. */
export function boltsBlock({ tightens }: TableBuilt, words: DrawingWords): Block {
  const { bolts } = words.steel.steps;
  const facts = new Map<string, Fact>();
  for (const { kind, joint, nm } of tightens) {
    const said: Fact = [bolts.at(kind, joint), bolts.nm(nm)];
    facts.set(said.join('|'), said);
  }
  return factsBlock(bolts.title, [...facts.values()]);
}

export function bringBlock({ steps, feet, tie, isZinced }: TableBuilt, words: DrawingWords): Block {
  const { bring } = words.steel.steps;
  const sizes = [...feet, ...steps.flatMap(({ bolts }) => bolts)].map(({ d }) => d);
  const wrench = [...new Set(sizes)].sort((a, b) => a - b).map((d) => `M${d}`);
  return notesBlock(
    bring.title,
    [
      ...(wrench.length === 0 ? [] : [bring.wrench(wrench.join(', '))]),
      ...(tie !== null || feet.some(({ cast }) => !cast) ? [bring.drill] : []),
      ...[bring.level, isZinced ? bring.paint : bring.marker],
    ],
    DRAWING_COLUMN.w,
  );
}

export function stepsNotes(built: TableBuilt, whole: boolean, words: DrawingWords): Block {
  const { notes } = words.steel.steps;
  const { ga, joints } = words.steel;
  const { kind, others, byEngineer, kit, waiting, bare } = built;
  const shown = new Set(kind.placed.map(({ number }) => number));
  const same = kind.numbers.filter((number) => !shown.has(number));
  const numbersOf = (alike: boolean) =>
    others
      .flatMap((other) => (other.alike === alike ? other.kind.numbers : []))
      .sort((a, b) => a - b);
  const said = (numbers: readonly number[], says: (tables: string) => string) =>
    numbers.length === 0 ? [] : [says(tablesSaid(numbers, words))];
  return notesBlock(
    words.notes,
    [
      ...said(same, notes.same),
      ...said(numbersOf(true), notes.others),
      ...said(numbersOf(false), notes.apart),
      ...(whole ? [] : [notes.end]),
      ...(kind.shares ? [ga.notes.shared] : []),
      ...(kit ? [notes.kit] : []),
      notes.small,
      ...said(bare, ga.notes.noSteel),
      ...said(byEngineer, notes.byEngineer),
      ...said(waiting, joints.notes.byEngineer),
      ...[notes.helmet, notes.wind, notes.power],
    ],
    DRAWING_COLUMN.w,
  );
}
