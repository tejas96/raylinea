import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { roofMovesOf } from './objects-ride';
import type { PanelRow } from './panels';
import { sizedMoveOn } from './panels-ride';
import { laidFollowed, laidOf, laidRead, type StudioSteel } from './steel';
import { steelPlaced } from './steel-places';

/**
 * The steel follows its roof, as the panels do (`panels-ride.ts`): a roof moved or
 * turned whole takes the places of its floors, walkways and pergolas with it, and turns the way its
 * beams run and its floor falls; a roof that grows with its picture stretches them, and the lengths
 * measured on it with them. What names a row, a roof or a frame that is gone is dropped by the next
 * change (`steelTidied`), never by a read.
 */

const rowsOf = (document: StudioDocument) => document.panels?.rows ?? [];

/**
 * The design with each steel row that was in step with its panels before its roof carried them in
 * step after: the roof moved the row, not a person, so the Structure step does not name it (`laid`
 * holds the row's place). A row out of step before keeps its old sum, to be named still.
 */
export function steelKeptInStep(before: StudioDocument, after: StudioDocument): StudioDocument {
  const { steel } = after;
  if (steel === undefined || before.panels === after.panels) return after;
  const kinds = [...(before.panels?.kinds ?? []), ...(after.panels?.kinds ?? [])];
  const specOf = new Map(kinds.map((kind) => [kind.id, kind.spec]));
  const sumOf = (row: PanelRow) => laidOf(row, specOf.get(row.kind));
  const was = new Map(rowsOf(before).map((row) => [row.id, row]));
  const now = new Map(rowsOf(after).map((row) => [row.id, row]));
  let changed = false;
  const rows = steel.rows.map((own) => {
    const row = was.get(own.row);
    const moved = now.get(own.row);
    if (row === undefined || moved === undefined) return own;
    const read = laidRead(own.laid, sumOf(row));
    // A row followed here before stays named as it was, at its new place.
    const laid =
      read === 'same'
        ? sumOf(moved)
        : read === 'here'
          ? (laidFollowed(own.laid, sumOf(row), sumOf(moved)) ?? own.laid)
          : own.laid;
    if (laid === own.laid) return own;
    changed = true;
    return { ...own, laid };
  });
  return changed ? { ...after, steel: { ...steel, rows } } : after;
}

/**
 * The design after a change, its steel gone with each roof that moved whole, after the panels
 * (`withRiders`). A change that placed the steel itself is left as it is.
 */
export function steelRiding(before: StudioDocument, after: StudioDocument): StudioDocument {
  const { steel } = after;
  if (steel === undefined || steel !== before.steel || before.roofs === after.roofs) return after;
  const moves = roofMovesOf(before, after);
  if (moves.size === 0) return after;
  const ridden = { ...after, steel: steelPlaced(steel, rowsOf(after), (id) => moves.get(id)) };
  return steelKeptInStep(before, ridden);
}

/** The design with the steel places of `roofs` stretched with them (a first true length). */
export function steelSizedWith(
  document: StudioDocument,
  roofs: ReadonlySet<string>,
  scaled: (point: GroundPoint) => GroundPoint,
): StudioDocument {
  const { steel } = document;
  if (steel === undefined || roofs.size === 0) return document;
  return { ...document, steel: steelPlaced(steel, rowsOf(document), sizedMoveOn(roofs, scaled)) };
}

/**
 * Whether the steel holds anything of its place, how often people come there among it: a site moved
 * away clears it then.
 */
export function steelHoldsPlace({ steel }: StudioDocument): boolean {
  if (steel === undefined) return false;
  const { rows, floors, walks, pergolas = [], land, use } = steel;
  return (
    land !== undefined ||
    use !== undefined ||
    [rows, floors, walks, pergolas].some((items) => items.length > 0)
  );
}

/**
 * What a design keeps of its steel on another site: its frames, the person's own choice. Its rows,
 * floors, walkways and pergolas, the land and how often people come there were facts of the old
 * place.
 */
export const steelCleared = ({ maker, frames }: StudioSteel): StudioSteel => ({
  maker,
  frames,
  rows: [],
  floors: [],
  walks: [],
});
