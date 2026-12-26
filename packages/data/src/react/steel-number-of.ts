import {
  panelsIn,
  rowNumberOf,
  type SetMetres,
  STEEL_ROW_NUMBER_RANGE,
  type SteelRange,
  type SteelRowNumber,
  type StructureFoot,
  type StudioDocument,
} from '@raylinea/domain';
import type { SteelMade, SteelRowMade } from '@raylinea/domain/studio-kernel';
import { steelLengthIn } from './steel-length-typing';
import { rowEndsOf } from './steel-marks-of';
import type { SteelLengthView, SteelNumberView } from './steel-sizes-view';

/**
 * A row's number open at the foot: what it stands at — a person's, else its
 * frame's — the stretch of its slider and what may be typed. Only while the row's leg lines are not
 * written down: a hand that put its lines decides the spacing leg by leg.
 */

/** A row number's slider, in metres: the usual stretch, inside what a reader takes. */
const SLIDE: Readonly<Record<SteelRowNumber, SteelRange>> = {
  span: { min: 1, max: 3 },
  end: { min: 0, max: 1 },
};

/** A row's number as the list says it: its table's place, from 1. */
export const rowNameOf = (table: number): number => table + 1;

/** The number of the row whose posts a table stands on, in one pergola (`SteelRowMade.postsOf`). */
export function postsRowOf(made: SteelMade, { postsOf }: SteelRowMade): number | null {
  const at = postsOf === undefined ? -1 : made.rows.findIndex(({ rows }) => rows[0] === postsOf);
  return at < 0 ? null : rowNameOf(at);
}

/** The steel row a table leads with, and its frame; `null` where the design has none of it. */
export function steelRowAt(document: StudioDocument | null, made: SteelMade | null, table: number) {
  const id = made?.rows[table]?.rows[0];
  const steel = document?.steel;
  const own = steel?.rows.find((row) => row.row === id);
  const frame = steel?.frames.find((one) => one.id === own?.frame);
  return own === undefined || frame === undefined ? null : { own, frame };
}

/** Whether a row's number may be set by itself: its hand writes no lines down. */
export const rowNumberFree = (
  document: StudioDocument | null,
  made: SteelMade | null,
  table: number,
): boolean => {
  const at = steelRowAt(document, made, table);
  return at !== null && at.own.hand?.lines === undefined;
};

/** The number open at the foot; `null` while none is. */
export function steelNumberOf(
  document: StudioDocument | null,
  made: SteelMade | null,
  foot: StructureFoot | null,
): SteelNumberView | null {
  if (foot?.kind !== 'number' || !rowNumberFree(document, made, foot.row)) return null;
  const at = steelRowAt(document, made, foot.row);
  if (at === null || made === null) return null;
  const { own, frame } = at;
  const set = rowNumberOf(own.hand, foot.number);
  const auto =
    foot.number === 'span'
      ? frame.spanM.metres
      : (frame.endM?.metres ?? rowEndsOf(made, foot.row)[0] ?? 0);
  const row = document?.panels?.rows.find((one) => one.id === own.row);
  return {
    table: foot.row,
    number: foot.number,
    panels: row === undefined ? 0 : panelsIn(row),
    ...steelLengthOf(foot.number, set, auto),
  };
}

/** A row's number as a sheet holds it: what it stands at — a person's, else `auto` — and who set it. */
export const steelLengthOf = (
  number: SteelRowNumber,
  set: SetMetres | undefined,
  auto: number,
): SteelLengthView =>
  steelLengthIn(
    set?.metres ?? auto,
    set?.setBy === 'person',
    STEEL_ROW_NUMBER_RANGE[number],
    SLIDE[number],
  );
