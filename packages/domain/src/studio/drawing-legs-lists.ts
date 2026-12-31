import {
  type FootStood,
  hasVaried,
  linesOfFeet,
  type OfAll,
  type TableStood,
} from './drawing-legs-seen';
import type { LegsHead, StoodOn } from './drawing-legs-words';
import type { Grid, GridColumn } from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import { LEG_ENDS } from './steel';

/** The lists of the foundation layout: each table by its corner, and each foot where a table's feet differ. */

const SHARES: Partial<Record<LegsHead, number>> = { table: 0.95, from: 0.75 };

/** Each table that stands on legs, or on what holds its rails, by its first foot from its corner. */
export function tablesStoodGrid(
  tables: readonly TableStood[],
  on: StoodOn,
  { count, length, none, steel }: DrawingWords,
): Grid {
  const { heads, each, varies } = steel.legs;
  const said = (value: OfAll) => {
    if (value === null) return none;
    return value === 'varies' ? varies : length(value);
  };
  const column = (head: LegsHead): GridColumn => ({
    ...{ head: heads[head], share: SHARES[head] ?? 1, side: 'end' },
  });
  const highs = LEG_ENDS.filter((end) => tables.some(({ alike }) => alike.highM[end] !== null));
  return {
    title: each(on),
    columns: [
      { ...column('table'), side: 'start', bold: true },
      ...(['from', 'along', 'square', 'each', 'deep', ...highs] as const).map(column),
    ],
    rows: tables.map(({ number, from, feet: [first], alike }) => [
      ...[count(number), from.letter],
      ...[first?.along ?? null, first?.up ?? null, alike.eachM, alike.deepM].map(said),
      ...highs.map((end) => said(alike.highM[end])),
    ]),
  };
}

/** One place of a table that has no length alike: a whole line of its feet, or one foot. */
interface PlaceListed {
  readonly end: FootStood['end'];
  /** Its place from the corner: along its line, or among the lines. */
  readonly nth: number;
  readonly along: number | null;
  readonly up: number | null;
  readonly highM: number | null;
}

/** The lines of a table whose feet all stand on lines and are alike on each: far fewer than its feet. */
function linesListed({ feet, alike }: TableStood): readonly PlaceListed[] | null {
  const lines = linesOfFeet(feet);
  if (lines === null || Object.values(alike.highM).includes('varies')) return null;
  const none = { end: null, along: null, up: null, highM: null };
  const across = lines.up.map((up, i): PlaceListed => {
    // The feet stand line by line along the table, so the first ones are one of each line up it.
    const { end = null, highM = null } = feet[i] ?? {};
    return { ...none, end, nth: i + 1, up, highM };
  });
  return [
    ...(alike.deepM === 'varies' ? across : []),
    ...(alike.eachM === 'varies'
      ? lines.along.map((along, i): PlaceListed => ({ ...none, nth: i + 1, along }))
      : []),
  ];
}

/** Each foot of a table, by its line and its place in it from the corner. */
function feetListed({ feet }: TableStood): readonly PlaceListed[] {
  const many = new Map<FootStood['end'], number>();
  return feet.map((foot) => {
    const nth = (many.get(foot.end) ?? 0) + 1;
    many.set(foot.end, nth);
    return { ...foot, nth };
  });
}

/** The places of the tables whose feet differ; `null`: none does. */
export function feetGrid(
  tables: readonly TableStood[],
  { count, length, none, steel }: DrawingWords,
): Grid | null {
  const { heads, one, row } = steel.legs;
  const own = tables.filter(hasVaried);
  if (own.length === 0) return null;
  const highs = own.some(({ on }) => on === 'legs');
  const column = (head: LegsHead): GridColumn => ({ head: heads[head], share: 1, side: 'end' });
  const said = (metres: number | null) => (metres === null ? none : length(metres));
  return {
    title: one,
    columns: [
      { ...column('table'), side: 'start', bold: true },
      ...(['leg', 'from', 'along', 'square'] as const).map(column),
      ...(highs ? [column('high')] : []),
    ],
    rows: own.flatMap((table) =>
      (linesListed(table) ?? feetListed(table)).map(({ end, nth, along, up, highM }) => [
        ...[row(table.number, end), count(nth), table.from.letter],
        ...[along, up, ...(highs ? [highM] : [])].map(said),
      ]),
    ),
  };
}
