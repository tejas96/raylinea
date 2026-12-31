import {
  DRAWING_GROUPS,
  type DrawingCode,
  type DrawingGroup,
  type DrawnSheet,
  drawingGroupOf,
  signStandsOn,
  signsOnSheet,
  VIEWS_SHEET,
} from '@raylinea/domain';
import type { ApprovalScreen } from './approval-view';
import type { WiringStands } from './drawings-view';

/**
 * What the design has not, so that a sheet is not in its set: nothing is wired, the wiring could not be worked out, no
 * inverter stands, no table has steel yet, there is no LA, or the pictures of the 3D were not made.
 */
export type SheetLack = 'wiring' | 'wiring_failed' | 'inverter' | 'steel' | 'la' | 'views';

const LA_SHEET: DrawingCode = 'E-06';
// An inverter with no string on it has a set without the drawing of the strings.
const ELECTRIC_LACK: Readonly<Record<WiringStands, SheetLack>> = {
  none: 'wiring',
  failed: 'wiring_failed',
  bare: 'inverter',
  feeds: 'wiring',
};

/** Why a sheet is not in the set; `null`: a design such as this one has none, and misses nothing. */
export function lackOfSheet(code: DrawingCode, wiring: WiringStands): SheetLack | null {
  if (code === VIEWS_SHEET) return 'views';
  const group = drawingGroupOf(code);
  if (group === 'structure') return 'steel';
  if (group !== 'electrical') return null;
  if (code === LA_SHEET && wiring !== 'none' && wiring !== 'failed') return 'la';
  return ELECTRIC_LACK[wiring];
}

/** The sheets of one kind, each with its place in the set from 0. */
export interface SheetGroup {
  readonly group: DrawingGroup;
  readonly sheets: readonly { readonly sheet: DrawnSheet; readonly nth: number }[];
  /** What the design has not, so that every sheet of this kind is missing, or the one of the LA. */
  readonly missing: 'wiring' | 'steel' | 'la' | null;
}

/** What a kind of sheet waits for while the set has none of it. A wiring that failed is said by its own step. */
function lackOf(group: DrawingGroup, wiring: WiringStands): SheetGroup['missing'] {
  if (group === 'electrical' && wiring === 'none') return 'wiring';
  return group === 'structure' ? 'steel' : null;
}

/** The sheets of a set by their kind. A kind with none is left out, unless it waits for something. */
export function sheetGroupsOf(
  sheets: readonly DrawnSheet[],
  { wiring }: { readonly wiring: WiringStands },
): readonly SheetGroup[] {
  return DRAWING_GROUPS.map((group): SheetGroup => {
    const own = sheets.flatMap((sheet, nth) =>
      drawingGroupOf(sheet.code) === group ? [{ sheet, nth }] : [],
    );
    if (own.length === 0) return { group, sheets: own, missing: lackOf(group, wiring) };
    const noLa = group === 'electrical' && !own.some(({ sheet }) => sheet.code === LA_SHEET);
    return { group, sheets: own, missing: noLa ? 'la' : null };
  }).filter(({ sheets: own, missing }) => own.length > 0 || missing !== null);
}

/** The drawings, each by its first sheet and that sheet's place among all, from 0. */
export const papersOf = (
  sheets: readonly DrawnSheet[],
): readonly { readonly sheet: DrawnSheet; readonly nth: number }[] =>
  sheets.flatMap((sheet, nth) =>
    sheets.findIndex(({ code }) => code === sheet.code) === nth ? [{ sheet, nth }] : [],
  );

/** Whether these drawings say who signed: `all` or `some` of them, or `none`; `null`: it is not known. */
export function signsOnPapers(
  drawings: readonly DrawingCode[],
  { names, signed }: Pick<ApprovalScreen, 'names' | 'signed'>,
): 'all' | 'some' | 'none' | null {
  if (names === null || signed === null) return null;
  if (!names) return 'none';
  const isWhole = drawings.every((code) =>
    signsOnSheet(code).every((kind) => {
      const sign = signed[kind];
      return sign !== null && signStandsOn(code, sign);
    }),
  );
  return isWhole ? 'all' : 'some';
}
