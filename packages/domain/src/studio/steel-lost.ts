import type { StudioDocument } from './document';
import type { PanelRow } from './panels';
import { panelsOf } from './panels-edit';
import { laidOf, type SteelHand, type SteelRow, type StudioSteel } from './steel';
import { handSidesOf } from './steel-hand-side';
import { steelRowNumberOf, steelTablesOf } from './steel-tables';

/**
 * What a change of the panels or the roofs would take of the steel a person changed by hand
 * (`T-M05-005`). The steel follows the panels' own acts in the same change
 * (`steel-follow.ts`): a piece keeps the lines that stand on it, a row gone leaves its steel aside. What
 * a hand placed and no piece kept would go in silence; so the step where the change is made asks
 * first, once for every row, and nothing is saved before the answer. Rows nobody changed by hand never
 * ask.
 */

/** Why the steel would go: rows changed with panels still under them, or every such row gone. */
export const STEEL_LOST_WHYS = ['changed', 'deleted', 'roof', 'laid_again'] as const;
export type SteelLostWhy = (typeof STEEL_LOST_WHYS)[number];

export interface SteelLost {
  /** The rows that lose something a hand placed, by panel row id as they were before the change. */
  readonly rows: readonly string[];
  /**
   * Their numbers as the person knew them: each row's table's place among the steel's tables before the
   * change, from 1 (`steelRowNumberOf`), as All steel says it.
   */
  readonly numbers: readonly number[];
  /**
   * Pairs of legs a hand moved or put on those rows: each a leg line, one leg in front and one behind, as
   * a row's sheet counts them ("3 pairs of legs").
   */
  readonly pairs: number;
  readonly why: SteelLostWhy;
  /** One row changed with panels left under it: how many panels its table has now; `null` otherwise. */
  readonly panels: number | null;
  /** The rows with steel the change leaves as they were. */
  readonly others: number;
  /** The rows after the change that hold what is left of that hand, by panel row id. */
  readonly into: readonly string[];
}

/** The things a hand placed on a row, on each side of it that differs. */
const placedOf = (hand: SteelHand | undefined): number =>
  hand === undefined ? 0 : handSidesOf(hand).reduce((sum, side) => sum + placedOn(side), 0);

/** The things a hand placed on a side: the row's own lines, and what it named on a line. */
function placedOn(hand: SteelHand): number {
  const named = (items: readonly { readonly line?: string }[] | undefined) =>
    (items ?? []).filter((item) => item.line !== undefined).length;
  const braced = typeof hand.braces === 'string' ? 0 : (hand.braces?.length ?? 0);
  return (
    pairsOf(hand) +
    named(hand.sizes) +
    named(hand.feet) +
    named(hand.bolts) +
    braced +
    (hand.beams?.length ?? 0) +
    (hand.rods?.length ?? 0) +
    (hand.joins?.length ?? 0)
  );
}

/** The leg lines a person put or pulled: each a pair of legs. */
const pairsOf = (hand: SteelHand | undefined): number =>
  (hand?.lines ?? []).filter((line) => line.hand === true).length;

const panelCount = (row: PanelRow) => row.across * row.up - row.out.length;

/** The panels of the table a row stands in, as All steel counts them. */
function panelsAt(document: StudioDocument, steel: StudioSteel, id: string): number {
  const { leadOf, joined } = steelTablesOf(document, steel);
  const lead = leadOf.get(id) ?? id;
  const ids = new Set([lead, ...(joined.get(lead) ?? []).map((row) => row.id)]);
  return panelsOf(document).rows.reduce(
    (sum, row) => (ids.has(row.id) ? sum + panelCount(row) : sum),
    0,
  );
}

/** Why the rows went, every one of them gone: their roof deleted, the roof laid again, or deleted. */
function goneWhy(before: StudioDocument, after: StudioDocument, rows: readonly PanelRow[]) {
  const roofs = new Set(after.roofs.map((roof) => roof.id));
  if (rows.some((row) => !roofs.has(row.on))) return 'roof';
  const was = new Set(panelsOf(before).rows.map((row) => row.id));
  return panelsOf(after).rows.some((row) => !was.has(row.id)) ? 'laid_again' : 'deleted';
}

/** The rows that lose something a hand placed, and the rows after the change that keep the rest. */
function lostRowsOf(
  before: StudioDocument,
  after: StudioDocument,
  was: StudioSteel,
  now: StudioSteel,
) {
  const beforeRows = panelsOf(before);
  const afterRows = panelsOf(after);
  const rowBefore = new Map(beforeRows.rows.map((row) => [row.id, row]));
  const rowAfter = new Map(afterRows.rows.map((row) => [row.id, row]));
  const specOf = new Map(
    [...beforeRows.kinds, ...afterRows.kinds].map((kind) => [kind.id, kind.spec]),
  );
  const sumOf = (row: PanelRow) => laidOf(row, specOf.get(row.kind));
  const steelAfter = new Map(now.rows.map((row) => [row.row, row]));
  const handBefore = new Map(was.rows.map((row) => [row.row, row.hand]));
  // The rows a hand's changes went to: a piece of its row, or a row that left its table.
  const pieces = now.rows.filter(
    (row) =>
      row.hand !== undefined && handBefore.get(row.row) === undefined && rowAfter.has(row.row),
  );
  const taken = new Set<string>();
  const leadWas = steelTablesOf(before, was).leadOf;
  const leadNow = steelTablesOf(after, now).leadOf;
  /** A row that stood before took over the hand of its own table alone. */
  const ofTable = (own: SteelRow, piece: SteelRow) =>
    !rowBefore.has(piece.row) || (leadWas.get(piece.row) ?? piece.row) === own.row;
  /** Whether a hand that was in use is kept on a row where another row's is: a row joined to that one. */
  const outOfUse = (own: SteelRow, kept: SteelRow) =>
    !leadWas.has(own.row) && leadNow.has(kept.row);
  /** What keeps a hand row's steel after the change: the row itself and its pieces; `null` when unchanged. */
  const keptOf = (own: SteelRow): SteelRow[] | null => {
    const row = rowBefore.get(own.row);
    const stands = rowAfter.get(own.row);
    const same = stands === undefined ? undefined : steelAfter.get(own.row);
    // A row whose panels did not change keeps its hand as it is, but where a row left its table or
    // another row's legs now hold it.
    const stood = stands !== undefined && row !== undefined && sumOf(stands) === sumOf(row);
    if (row === undefined || (stood && same?.hand === own.hand && !outOfUse(own, own))) return null;
    const free = pieces.filter(
      (piece) => !taken.has(piece.row) && piece.frame === own.frame && ofTable(own, piece),
    );
    for (const piece of free) taken.add(piece.row);
    return [...(same === undefined ? [] : [same]), ...free];
  };
  const lost: SteelRow[] = [];
  const into: string[] = [];
  let pairs = 0;
  for (const own of was.rows) {
    const placed = placedOf(own.hand);
    const kept = placed === 0 ? null : keptOf(own);
    if (kept === null) continue;
    const used = kept.filter((each) => !outOfUse(own, each));
    if (used.reduce((sum, each) => sum + placedOf(each.hand), 0) >= placed) continue;
    lost.push(own);
    into.push(...kept.map((each) => each.row));
    // A row still there says all its pairs; one that is gone, those no other row took over.
    const passed = rowAfter.has(own.row) ? [] : used;
    pairs += pairsOf(own.hand) - passed.reduce((sum, each) => sum + pairsOf(each.hand), 0);
  }
  return { lost, into, pairs, rowBefore, rowAfter };
}

/**
 * What the change from `before` to `after` would take of the steel a hand changed; `null` where it
 * takes nothing, where neither the panels nor the roofs changed, or where the design has no steel.
 * A row cut in pieces keeps on its pieces what stands on them: what is lost is what no piece kept.
 */
export function steelLostOf(before: StudioDocument, after: StudioDocument): SteelLost | null {
  const was = before.steel;
  const now = after.steel;
  if (was === undefined || now === undefined) return null;
  if (before.panels === after.panels && before.roofs === after.roofs) return null;
  if (was.rows.every((row) => placedOf(row.hand) === 0)) return null;
  const { lost, into, pairs, rowBefore, rowAfter } = lostRowsOf(before, after, was, now);
  if (lost.length === 0) return null;
  const tables = steelTablesOf(before, was);
  const lostRows = lost.flatMap((own) => rowBefore.get(own.row) ?? []);
  const standing = lostRows.filter((row) => rowAfter.has(row.id));
  const [only] = standing;
  const intoSet = new Set(into);
  return {
    rows: lost.map((own) => own.row),
    numbers: [...new Set(lost.flatMap((own) => steelRowNumberOf(tables, own.row) ?? []))],
    pairs,
    why: standing.length > 0 ? 'changed' : goneWhy(before, after, lostRows),
    panels: lost.length === 1 && only !== undefined ? panelsAt(after, now, only.id) : null,
    others: now.rows.filter((own) => rowAfter.has(own.row) && !intoSet.has(own.row)).length,
    into,
  };
}

/**
 * The design as the change left it, the question answered: *Keep my legs* keeps what still has a panel
 * over it, *Make it new* (`fresh`) gives the rows back to the maker; a delete has no such choice, so what
 * another row of the table took over stays. Either way their steel is in step with their panels again, and
 * the steel of rows that are gone goes with them.
 */
export function steelLostAnswered(
  document: StudioDocument,
  lost: SteelLost,
  fresh: boolean,
): StudioDocument {
  const steel = document.steel;
  if (steel === undefined) return document;
  const { rows, kinds } = panelsOf(document);
  const specOf = new Map(kinds.map((kind) => [kind.id, kind.spec]));
  const byId = new Map(rows.map((row) => [row.id, row]));
  const into = new Set(lost.into);
  const asked = new Set(lost.rows);
  const kept = steel.rows.flatMap((own): SteelRow[] => {
    const row = byId.get(own.row);
    if (row === undefined) return asked.has(own.row) ? [] : [own];
    if (!into.has(own.row)) return [own];
    const laid = laidOf(row, specOf.get(row.kind));
    if (!fresh || lost.why !== 'changed') return [{ ...own, laid }];
    const { hand: _hand, ...plain } = own;
    return [{ ...plain, laid }];
  });
  return { ...document, steel: { ...steel, rows: kept } };
}
