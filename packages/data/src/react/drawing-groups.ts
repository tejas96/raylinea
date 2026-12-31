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
import type { DrawingsShown, SheetsTab, WiringStands } from './drawings-view';

/**
 * What the design has not, so that a sheet is not in its set, in the order that a list says them: nothing is wired, the
 * wiring could not be worked out, no inverter stands, no table has steel yet, its steel has no bar to cut, no piece of it
 * is drilled in the workshop, there is no LA, or the pictures of the 3D were not made.
 */
export const SHEET_LACKS = [
  ...(['wiring', 'wiring_failed', 'inverter', 'steel', 'bars', 'holes', 'la', 'views'] as const),
] as const;
export type SheetLack = (typeof SHEET_LACKS)[number];

const LA_SHEET: DrawingCode = 'E-06';
const CUT_SHEET: DrawingCode = 'S-04';
// An inverter with no string on it has a set without the drawing of the strings.
const ELECTRIC_LACK: Readonly<Record<WiringStands, SheetLack>> = {
  none: 'wiring',
  failed: 'wiring_failed',
  bare: 'inverter',
  feeds: 'wiring',
};

const HOLES_SHEET: DrawingCode = 'S-05';

/** Why a sheet that a table is made or put up from is not in the set: panels held straight on a roof have no bar. */
const lackOfBars = (sheets: readonly DrawnSheet[]): 'steel' | 'bars' =>
  sheets.some(({ code }) => drawingGroupOf(code) === 'structure') ? 'bars' : 'steel';

/** Why a sheet is not in the set; `null`: a design such as this one has none, and misses nothing. */
export function lackOfSheet(
  code: DrawingCode,
  { sheets, wiring }: { readonly sheets: readonly DrawnSheet[]; readonly wiring: WiringStands },
): SheetLack | null {
  if (code === VIEWS_SHEET) return 'views';
  const group = drawingGroupOf(code);
  if (code === HOLES_SHEET && sheets.some((sheet) => sheet.code === CUT_SHEET)) return 'holes';
  if (group === 'workshop' || group === 'crew') return lackOfBars(sheets);
  if (group === 'structure') return 'steel';
  if (group !== 'electrical') return null;
  if (code === LA_SHEET && wiring !== 'none' && wiring !== 'failed') return 'la';
  return ELECTRIC_LACK[wiring];
}

/** The sheets of one kind, each with its place in the set from 0. */
export interface SheetGroup {
  readonly group: DrawingGroup;
  readonly sheets: readonly { readonly sheet: DrawnSheet; readonly nth: number }[];
  /** What the design has not, so that every sheet of this kind is missing, or the one of the LA or of the cuts. */
  readonly missing: Extract<SheetLack, 'wiring' | 'steel' | 'bars' | 'la'> | null;
}

/** What a kind of sheet waits for while the set has none of it. A wiring that failed is said by its own step. */
function lackOf(
  group: DrawingGroup,
  sheets: readonly DrawnSheet[],
  wiring: WiringStands,
): SheetGroup['missing'] {
  if (group === 'electrical' && wiring === 'none') return 'wiring';
  if (group === 'structure') return 'steel';
  // The crew's sheets wait for what those of the workshop wait for, which stand over them and say it.
  return group === 'workshop' ? lackOfBars(sheets) : null;
}

const TAB_OF: Readonly<Record<DrawingGroup, SheetsTab>> = {
  ...{ layout: 'drawings', electrical: 'drawings', structure: 'drawings' },
  ...{ workshop: 'fabrication', crew: 'fabrication' },
};

/** The sheets of a tab by their kind. A kind with none is left out, unless it waits for something. */
export function sheetGroupsOf(
  sheets: readonly DrawnSheet[],
  { tab, wiring }: Pick<DrawingsShown, 'tab' | 'wiring'>,
): readonly SheetGroup[] {
  return DRAWING_GROUPS.filter((group) => TAB_OF[group] === tab)
    .map((group): SheetGroup => {
      const own = sheets.flatMap((sheet, nth) =>
        drawingGroupOf(sheet.code) === group ? [{ sheet, nth }] : [],
      );
      if (own.length === 0) return { group, sheets: own, missing: lackOf(group, sheets, wiring) };
      const has = (code: DrawingCode) => own.some(({ sheet }) => sheet.code === code);
      if (group === 'electrical' && !has(LA_SHEET)) return { group, sheets: own, missing: 'la' };
      // Steel that comes as a kit has a sheet of its joints, and no bar to cut.
      const noBars = group === 'workshop' && !has(CUT_SHEET);
      return { group, sheets: own, missing: noBars ? lackOfBars(sheets) : null };
    })
    .filter(({ sheets: own, missing }) => own.length > 0 || missing !== null);
}

/**
 * Where the sheet that is asked for stands among those of a tab; the nearest one before it, where the set has become
 * shorter. The sheets of a tab stand by their kind, so their places in the set do not only go up.
 */
export function placeInTab(own: SheetGroup['sheets'], asked: number): number {
  const near = Math.max(...own.map(({ nth }) => nth).filter((nth) => nth <= asked));
  return Math.max(
    0,
    own.findIndex(({ nth }) => nth === near),
  );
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
