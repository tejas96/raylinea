import type { PartScope, SteelPick, StructureFoot, StudioDocument } from '@raylinea/domain';
import { barCodeOf, type SteelMade } from '@raylinea/domain/studio-kernel';
import { steelPartOf } from './steel-joint-of';
import { sizedPartOf, sizedScopeOf } from './steel-leg-sheets-of';
import { pickKeyOf } from './steel-pick';
import type { SteelInHand, SteelLit } from './steel-rows-view';

/**
 * What a person has in hand on the steel: lit in
 * the studio blue — a picked part; while a sheet changes it, the part, its row or every row its switch
 * reaches; All steel's lit and picked rows — and what the camera keeps in view: the part, or the row, the
 * sheet works on. Read off the design's own steel, so the blue is what a change reaches.
 */

const NONE: SteelLit = { bars: [], spots: [] };
const NOTHING_IN_HAND: SteelInHand = { lit: NONE, near: null, nearKey: null };

const LEG = barCodeOf('leg');

/** Every table, by its place in the maker's answer. */
const allOf = (made: SteelMade): number[] => made.rows.map((_, table) => table);

/** The tables of one panel row: those led by the same row as `table`. */
function rowTablesOf(made: SteelMade, table: number): number[] {
  const lead = made.rows[table]?.rows[0];
  return lead === undefined ? [table] : allOf(made).filter((t) => made.rows[t]?.rows[0] === lead);
}

/** The tables on the frame of `table`'s row: what *All rows* of a section changes. */
function frameTablesOf(made: SteelMade, document: StudioDocument | null, table: number): number[] {
  const frames = new Map((document?.steel?.rows ?? []).map((row) => [row.row, row.frame]));
  const frameOf = (t: number) => frames.get(made.rows[t]?.rows[0] ?? '');
  const frame = frameOf(table);
  return frame === undefined ? allOf(made) : allOf(made).filter((t) => frameOf(t) === frame);
}

/** The bars of `tables` that `keep` takes. */
function barsIn(made: SteelMade, tables: readonly number[], keep: (code: number) => boolean) {
  const bars: number[] = [];
  for (const table of tables) {
    const range = made.rows[table]?.bars;
    if (range === undefined) continue;
    for (let i = range[0]; i < range[1]; i++) if (keep(made.bars.kind[i] as number)) bars.push(i);
  }
  return bars;
}

/** The small parts of `tables` of one kind. */
function spotsIn(made: SteelMade, tables: readonly number[], kind: number) {
  const spots: number[] = [];
  for (const table of tables) {
    const range = made.rows[table]?.spots;
    if (range === undefined) continue;
    for (let i = range[0]; i < range[1]; i++) if (made.spots.kind[i] === kind) spots.push(i);
  }
  return spots;
}

/** The legs of `tables`: what a row's own numbers and its height change. */
const legsIn = (made: SteelMade, tables: readonly number[]): SteelLit => ({
  bars: barsIn(made, tables, (code) => code === LEG),
  spots: [],
});

/** Every bar of `tables`, and the small parts of one that has none (rail-less brackets). */
function wholeOf(made: SteelMade, tables: readonly number[]): SteelLit {
  const spots = tables.flatMap((table) => {
    const row = made.rows[table];
    if (row === undefined || row.bars[0] !== row.bars[1]) return [];
    return Array.from({ length: row.spots[1] - row.spots[0] }, (_, i) => row.spots[0] + i);
  });
  return { bars: barsIn(made, tables, () => true), spots };
}

/** The picked part itself; nothing where the steel holds it no more. */
function partLit(made: SteelMade, pick: SteelPick): SteelLit {
  const part = steelPartOf(made, pick);
  return part === null ? NONE : { bars: part.bars, spots: part.spots };
}

/**
 * Every part like the picked one in `tables`: the part a section sheet sizes for a bar — a cross brace
 * and a knee brace are one brace — else its own kind.
 */
function likeIn(made: SteelMade, tables: readonly number[], pick: SteelPick): SteelLit {
  if (pick.part === 'spot') return { bars: [], spots: spotsIn(made, tables, pick.kind) };
  const sized = sizedPartOf(pick);
  const like = (code: number) =>
    sized === null ? code === pick.kind : sizedPartOf({ ...pick, kind: code }) === sized;
  return { bars: barsIn(made, tables, like), spots: [] };
}

/**
 * The parts a sheet's switch reaches: this part, its row, or every row — `every`: the tables *All rows*
 * means for this sheet (a section's frame, or every table for the feet and a joint).
 */
function scopeLit(
  made: SteelMade,
  pick: SteelPick,
  scope: PartScope,
  every: readonly number[],
): SteelLit {
  if (scope === 'part') return partLit(made, pick);
  return likeIn(made, scope === 'row' ? rowTablesOf(made, pick.row) : every, pick);
}

/** The whole table a row's sheet is open on: the camera keeps all of it in view. */
const tableNear = (made: SteelMade, table: number): Pick<SteelInHand, 'near' | 'nearKey'> => ({
  near: wholeOf(made, [table]),
  nearKey: `row|${table}`,
});

/** A sheet on one part: its scope lit, the part itself kept in view. */
function onPart(lit: SteelLit, made: SteelMade, pick: SteelPick): SteelInHand {
  return { lit, near: partLit(made, pick), nearKey: pickKeyOf(pick) };
}

/** A leg's sheet: its section's scope lit, or the legs its row's height moves. */
function legSheetOf(
  made: SteelMade,
  document: StudioDocument | null,
  foot: Extract<StructureFoot, { kind: 'leg' }>,
): SteelInHand {
  const { pick } = foot;
  if (foot.sheet === 'height') {
    const tables = foot.scope === 'all' ? allOf(made) : rowTablesOf(made, pick.row);
    return onPart(legsIn(made, tables), made, pick);
  }
  // The switch as the part reads it: a purlin has no *This part*, a beam no *All rows*.
  const part = sizedPartOf(pick);
  const scope = part === null ? foot.scope : sizedScopeOf(part, foot.scope);
  return onPart(scopeLit(made, pick, scope, frameTablesOf(made, document, pick.row)), made, pick);
}

/**
 * A row's own numbers: the legs of the rows it changes lit — those picked in All steel, the row, or
 * every row — and the row itself kept in view.
 */
function rowSheetOf(
  made: SteelMade,
  foot: Extract<StructureFoot, { kind: 'row' }>,
  picked: readonly number[] | null,
): SteelInHand {
  const tables = picked ?? (foot.scope === 'all' ? allOf(made) : rowTablesOf(made, foot.row));
  const legs = legsIn(made, tables);
  // A row with no legs to light is lit whole.
  const lit = legs.bars.length > 0 ? legs : wholeOf(made, rowTablesOf(made, foot.row));
  return { lit, ...tableNear(made, foot.row) };
}

/**
 * What is in hand as the foot stands. `picked`: the rows picked in All steel; `lit`: its row tapped
 * there. A view or a card holds nothing; All steel lights its rows but leaves the view the person's.
 */
export function steelInHandOf(
  made: SteelMade | null,
  document: StudioDocument | null,
  foot: StructureFoot | null,
  picked: readonly number[] | null,
  lit: number | null,
): SteelInHand {
  if (made === null || foot === null) return NOTHING_IN_HAND;
  switch (foot.kind) {
    case 'part':
    case 'rails':
    case 'leg_out':
      return onPart(partLit(made, foot.pick), made, foot.pick);
    case 'place':
      return foot.pick === null
        ? NOTHING_IN_HAND
        : onPart(partLit(made, foot.pick), made, foot.pick);
    case 'leg':
      return legSheetOf(made, document, foot);
    case 'feet':
    case 'joint':
      return onPart(scopeLit(made, foot.pick, foot.scope, allOf(made)), made, foot.pick);
    case 'row':
      return rowSheetOf(made, foot, picked);
    case 'number':
      return { lit: legsIn(made, rowTablesOf(made, foot.row)), ...tableNear(made, foot.row) };
    case 'rows': {
      // All steel lights its rows whole; the list is of every row, so the view stays.
      const tables = [...(picked ?? []), ...(lit === null ? [] : [lit])];
      return {
        lit: wholeOf(made, tables),
        near: null,
        nearKey: null,
      };
    }
    default:
      return NOTHING_IN_HAND;
  }
}
