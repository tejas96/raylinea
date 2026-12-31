import type { StudioDocument } from './document';
import type { LegsMade } from './drawing-words';
import { roofOnSlab } from './panel-holds';
import type { StudioSteel } from './steel';
import { byEngineerStanding } from './steel-by-engineer';
import type { SteelMade, SteelRowMade } from './steel-maker';
import { SPOT_MARKS, spotKindOf } from './steel-maker-kinds';
import { tableByEngineer } from './steel-notes-said';
import { steelTablesOf } from './steel-tables';

/** What of a design's steel is made, what an engineer draws and what has none yet. */

/**
 * The rows of the design with steel, each with its table, frame, roof and hold, and its table's low edge
 * (a row joined up the slope stands higher on the same frame): none gone with its panels.
 */
export function rowsWithSteel(document: StudioDocument, steel: StudioSteel) {
  const rows = new Map((document.panels?.rows ?? []).map((row) => [row.id, row]));
  const { leadOf } = steelTablesOf(document, steel);
  const slabs = new Set(
    document.roofs.flatMap((roof) => (roofOnSlab(roof, steel.floors) ? [roof.id] : [])),
  );
  return steel.rows.flatMap((own) => {
    const row = rows.get(own.row);
    if (row === undefined) return [];
    const table = leadOf.get(own.row) ?? own.row;
    const lowM = (rows.get(table) ?? row).low.metres;
    return [
      { table, frame: own.frame, roof: row.on, hold: row.hold, lowM, slab: slabs.has(row.on) },
    ];
  });
}

/** Whether the maker made no part for a table: a place it only marks is none. */
export function madeNothing({ spots }: SteelMade, table: SteelRowMade): boolean {
  if (table.bars[0] !== table.bars[1]) return false;
  for (let i = table.spots[0]; i < table.spots[1]; i++) {
    const kind = spotKindOf(spots.kind[i] as number);
    if (kind === null || !SPOT_MARKS.has(kind)) return false;
  }
  return true;
}

/** The tables whose frame an engineer draws, by their place in the maker's answer, from 0. */
export const tablesByEngineer = (made: SteelMade, marked: ReadonlySet<string>): readonly number[] =>
  made.rows.flatMap((table, at) => (tableByEngineer(table, marked) ? [at] : []));

/**
 * The tables with no steel, whatever they wait for, and the rows of panels given none; those an engineer
 * draws (`byEngineer`, their places in the maker's list) are counted apart.
 */
export function bareRowsOf(
  made: SteelMade,
  document: StudioDocument,
  steel: StudioSteel,
  byEngineer: readonly number[],
): number {
  const rows = document.panels?.rows ?? [];
  const bare = made.rows.filter(
    (table, at) => !byEngineer.includes(at) && madeNothing(made, table),
  );
  return bare.length + rows.length - rowsWithSteel(document, steel).length;
}

/** The legs of the steel as it is made: a table that an engineer draws, or one with no steel, has none yet. */
export function legsMadeOf(
  made: SteelMade,
  document: StudioDocument,
  steel: StudioSteel,
): LegsMade {
  const left = tablesByEngineer(made, byEngineerStanding(steel.byEngineer, document.panels));
  return {
    legs: made.rows.reduce((sum, row, at) => sum + (left.includes(at) ? 0 : row.legs), 0),
    tablesLeft: left.length + bareRowsOf(made, document, steel, left),
  };
}
