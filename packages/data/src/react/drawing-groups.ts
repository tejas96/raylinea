import {
  DRAWING_GROUPS,
  type DrawingGroup,
  type DrawnSheet,
  drawingGroupOf,
} from '@raylinea/domain';

/** The sheets of one kind, each with its place in the set from 0. */
export interface SheetGroup {
  readonly group: DrawingGroup;
  readonly sheets: readonly { readonly sheet: DrawnSheet; readonly nth: number }[];
  /** What the design has not, so that all the sheets of this kind are missing, or the one of the LA. */
  readonly missing: 'wiring' | 'la' | null;
}

/** The sheets of a set by their kind. A kind with none is left out, but for the electrical ones that wait. */
export function sheetGroupsOf(
  sheets: readonly DrawnSheet[],
  noWiring: boolean,
): readonly SheetGroup[] {
  return DRAWING_GROUPS.map((group): SheetGroup => {
    const own = sheets.flatMap((sheet, nth) =>
      drawingGroupOf(sheet.code) === group ? [{ sheet, nth }] : [],
    );
    const without = own.some(({ sheet }) => sheet.code === 'E-06') ? null : 'la';
    // Sheets that are there wait for nothing.
    const lacks = own.length === 0 && noWiring ? 'wiring' : without;
    return { group, sheets: own, missing: group === 'electrical' ? lacks : null };
  }).filter(({ sheets: own, missing }) => own.length > 0 || missing === 'wiring');
}
