import type { CardLine, SteelRow, StudioDocument, StudioSteel } from '@raylinea/domain';
import { steelTablesOf } from '@raylinea/domain/studio-kernel';
import { STANDING } from './steel-card-keys';
import type { SteelChangeView } from './steel-change-view';
import { lineShareOf } from './steel-line-share';
import type { StepSteels } from './use-steel-made';

/**
 * *As now* with a row's own changes taken back is no longer the steel that stands: the same frame is made
 * new there. What stands is then said beside it.
 */

/** The steel that stands on one line's rows. */
const standingOn = (steels: StepSteels, line: CardLine) =>
  steels.coming.has(STANDING) ? null : lineShareOf(steels.answers.get(STANDING), line);

/**
 * The rows of `back` a hand changed, whose changes a yes would take back: only those that lead their
 * table, for a row joined to another stands on that one's steel, its own changes in no use.
 */
export function givenUpOf(
  document: StudioDocument,
  steel: StudioSteel,
  back: ReadonlySet<string>,
): readonly SteelRow[] {
  const own = steel.rows.filter((row) => row.hand !== undefined && back.has(row.row));
  if (own.length === 0) return own;
  const { leadOf } = steelTablesOf(document, steel);
  return own.filter((row) => !leadOf.has(row.row));
}

/**
 * The same frame made new there, for a row's own changes are taken back, with what stands now to weigh it
 * against; on a line among several, its rows alone. `null` where none of them loses any.
 */
export function anewOf(
  steels: StepSteels,
  given: readonly SteelRow[],
  line: CardLine | null,
): SteelChangeView['now']['anew'] {
  if (!given.some(({ row }) => line === null || line.rows.includes(row))) return null;
  return { stands: line === null ? steels.own : standingOn(steels, line) };
}
