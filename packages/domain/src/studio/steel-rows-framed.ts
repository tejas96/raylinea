import type { StudioDocument } from './document';
import type { PanelRow, StudioPanels } from './panels';
import { panelsOf } from './panels-edit';
import {
  STEEL_LAID_NEW,
  STEEL_ROWS_MAX,
  type SteelFrameId,
  type SteelLaid,
  type SteelRow,
  type StudioSteel,
} from './steel';
import { tableLeadsOf } from './steel-tables';

/**
 * The steel a new panel row takes by itself once the design's steel was said yes to: its roof's own
 * frame, held the same way.
 */

/** The design's steel; `null` while it has no rows (none chosen, or only answers kept). */
export const steelOf = (document: StudioDocument): StudioSteel | null =>
  document.steel === undefined || document.steel.rows.length === 0 ? null : document.steel;

/** The key rows share a frame by on one roof: the roof and how the row is held. */
const placeKey = (row: Pick<PanelRow, 'on' | 'hold'>) => `${row.on}|${row.hold}`;

/**
 * The frame a row with no steel takes on each roof and hold: the one most rows there stand on. A roof
 * or a hold with no steel on it gives none: its rows are left as they are (an asbestos roof, a hold no
 * maker of this build makes).
 */
export function framesByPlace(steel: Pick<StudioSteel, 'rows'>, rows: readonly PanelRow[]) {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const counts = new Map<string, Map<SteelFrameId, number>>();
  for (const own of steel.rows) {
    const row = byId.get(own.row);
    if (row === undefined) continue;
    const key = placeKey(row);
    const frames = counts.get(key) ?? new Map<SteelFrameId, number>();
    frames.set(own.frame, (frames.get(own.frame) ?? 0) + 1);
    counts.set(key, frames);
  }
  const most = new Map<string, SteelFrameId>();
  for (const [key, frames] of counts) {
    const [first] = [...frames.entries()].sort((a, b) => b[1] - a[1]);
    if (first !== undefined) most.set(key, first[0]);
  }
  return (row: PanelRow): SteelFrameId | null => most.get(placeKey(row)) ?? null;
}

/** Which rows take new steel, the sum each is written with, and the frame of its roof and hold. */
interface RowsWanted {
  readonly wanted: (row: PanelRow) => boolean;
  readonly laid: (row: PanelRow) => SteelLaid;
  readonly frameFor: (row: PanelRow) => SteelFrameId | null;
}

/**
 * New steel rows for panel rows `wanted` keeps that have none: each on its roof and hold's frame, or on
 * the frame of the row it joins in one table.
 */
export function rowsFramed(
  steel: StudioSteel,
  { rows, kinds }: Pick<StudioPanels, 'rows' | 'kinds'>,
  { wanted, laid, frameFor }: RowsWanted,
): SteelRow[] {
  const own = new Map(steel.rows.map((row) => [row.row, row.frame]));
  const bare = rows.filter((row) => !own.has(row.id) && wanted(row));
  if (bare.length === 0) return [];
  const added = new Set(bare);
  const leadOf = tableLeadsOf(
    rows.filter((row) => own.has(row.id) || added.has(row)),
    kinds,
  );
  const room = Math.max(0, STEEL_ROWS_MAX - steel.rows.length);
  return bare
    .flatMap((row): SteelRow[] => {
      const frame = own.get(leadOf.get(row.id) ?? '') ?? frameFor(row);
      return frame === null ? [] : [{ row: row.id, frame, laid: laid(row) }];
    })
    .slice(0, room);
}

/**
 * The design after a change with each panel row it added given steel at once, on the frame its roof's
 * rows stand on, or stood on before the change: a roof laid again keeps its frame, also where every old
 * row went. Its sum is one no panels give, so the Structure step names it once. Rows that were there
 * before the change are left to the step's note. The same design with nothing to add, or no steel chosen.
 */
export function steelFramedNew(before: StudioDocument, after: StudioDocument): StudioDocument {
  const { steel } = after;
  if (steel === undefined || before.panels === after.panels) return after;
  const had = steelOf(before)?.rows ?? [];
  if (steel.rows.length === 0 && had.length === 0) return after;
  const rowsBefore = panelsOf(before).rows;
  const was = new Set(rowsBefore.map((row) => row.id));
  const panels = panelsOf(after);
  const frames = new Set<string>(steel.frames.map((frame) => frame.id));
  const held = new Set(steel.rows.map((row) => row.row));
  const gone = had.filter((row) => !held.has(row.row) && frames.has(row.frame));
  const added = rowsFramed(steel, panels, {
    wanted: (row) => !was.has(row.id),
    laid: () => STEEL_LAID_NEW,
    // Of a row in both, the last read wins: where it stands now.
    frameFor: framesByPlace({ rows: [...steel.rows, ...gone] }, [...rowsBefore, ...panels.rows]),
  });
  return added.length === 0
    ? after
    : { ...after, steel: { ...steel, rows: [...steel.rows, ...added] } };
}
