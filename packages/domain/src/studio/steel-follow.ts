import type { StudioDocument } from './document';
import type { PanelRow } from './panels';
import type { RowChange } from './row-pieces';
import { laidInStep, laidOf, STEEL_PERGOLA_ROWS_READ_MAX, type SteelRow } from './steel';
import { handsCarried } from './steel-follow-hand';

/**
 * The steel follows the panels' own acts: a row split, cut by *Take out*, pulled at an
 * end, trimmed or copied keeps its steel, in the same change, so one Undo takes both back, and a page
 * with no steel maker can do it. A piece keeps a hand's lines that stand on it, and what the hand named
 * on a line goes with that line (`handsCarried`, which every other change of the rows takes too). A row gone leaves its steel aside, not drawn,
 * until the Structure step names it (`steelTidied`).
 *
 * `laid` says whether the steel is in step with the panels. Every piece of a row cut in two or more,
 * like a row left as one piece, keeps the row's own sum, so the Structure step names each as changed
 * (a hand's row as followed here, `steelMarkedHere`). The step's own split takes the sums again
 * (`steelSplitAtJoint`): its pieces are never named.
 */

/**
 * The design with the steel of each row that was cut handed to its pieces, every cut of one change
 * together: `after` is the design `before` with those pieces in their place. A row with no piece left
 * leaves its steel to `steelTidied`. `null` where a pergola over a row would hold more rows than a
 * reader takes: a pergola is never cut short.
 */
export function steelSplit(
  before: StudioDocument,
  after: StudioDocument,
  cuts: readonly RowChange[],
): StudioDocument | null {
  const { steel } = after;
  if (steel === undefined) return after;
  const framed = new Set(steel.rows.map((row) => row.row));
  const cut = cuts.filter(({ parent, pieces }) => pieces.length > 0 && framed.has(parent.id));
  if (cut.length === 0) return after;
  const idsOf = new Map(
    cut.map(({ parent, pieces }) => [parent.id, pieces.map(({ row }) => row.id)]),
  );
  const pergolas = steel.pergolas?.map((pergola) =>
    pergola.rows.some((row) => idsOf.has(row))
      ? { ...pergola, rows: [...new Set(pergola.rows.flatMap((row) => idsOf.get(row) ?? [row]))] }
      : pergola,
  );
  if (pergolas?.some((pergola) => pergola.rows.length > STEEL_PERGOLA_ROWS_READ_MAX)) return null;
  const rows = steel.rows.flatMap((own): readonly SteelRow[] =>
    (idsOf.get(own.row) ?? [own.row]).map((row) => (row === own.row ? own : { ...own, row })),
  );
  const from = cut.flatMap(({ parent, pieces }) =>
    pieces.map(({ row, column, tier }) => [row.id, { row: parent, column, tier }] as const),
  );
  return handsCarried(
    before,
    { ...after, steel: { ...steel, rows, ...(pergolas === undefined ? {} : { pergolas }) } },
    new Map(from),
  );
}

/**
 * The design with steel for each copy of a row that has steel, as on the row it copies: the same frame,
 * and what a hand changed there (`before`: the design with no copy yet). A copy stands elsewhere, so it takes its own sum where the row's steel was
 * in step with its panels, and the row's old one where it was not, to be named as the row is.
 */
export function steelCopied(
  before: StudioDocument,
  document: StudioDocument,
  copies: readonly { readonly row: string; readonly of: string }[],
): StudioDocument {
  const { steel, panels } = document;
  if (steel === undefined || copies.length === 0) return document;
  const of = new Map(steel.rows.map((row) => [row.row, row]));
  const rows = new Map((panels?.rows ?? []).map((row) => [row.id, row]));
  const specOf = new Map((panels?.kinds ?? []).map((kind) => [kind.id, kind.spec]));
  const sumOf = (row: PanelRow) => laidOf(row, specOf.get(row.kind));
  const added = copies.flatMap(({ row, of: from }): SteelRow[] => {
    const source = of.get(from);
    if (source === undefined) return [];
    const copy = rows.get(row);
    const original = rows.get(from);
    const inStep =
      copy !== undefined && original !== undefined && laidInStep(source.laid, sumOf(original));
    return [{ ...source, row, laid: inStep ? sumOf(copy) : source.laid }];
  });
  if (added.length === 0) return document;
  const from = copies.flatMap(({ row, of: source }) => {
    const original = rows.get(source);
    return original === undefined ? [] : [[row, { row: original, column: 0, tier: 0 }] as const];
  });
  const copied = { ...document, steel: { ...steel, rows: [...steel.rows, ...added] } };
  return handsCarried(before, copied, new Map(from));
}
