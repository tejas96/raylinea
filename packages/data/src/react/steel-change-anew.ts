import type { CardLine, SteelRow, StudioSteel } from '@raylinea/domain';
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

/** The rows a hand changed whose changes the yes takes back. */
export const givenUpOf = (steel: StudioSteel, back: ReadonlySet<string>): readonly SteelRow[] =>
  steel.rows.filter((row) => row.hand !== undefined && back.has(row.row));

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
