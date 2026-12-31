import {
  DRAWING_GROUPS,
  type DrawingGroup,
  type DrawnSheet,
  drawingGroupOf,
} from '@raylinea/domain';

/** The sheets of one kind, each with its place in the set from 0. */
export interface SheetGroup {
  readonly group: DrawingGroup;
  /** None: the design has no wiring, which its electrical sheets wait for. */
  readonly sheets: readonly { readonly sheet: DrawnSheet; readonly nth: number }[];
}

/** The sheets of a set by their kind. A kind with none is left out, but for the electrical ones that wait. */
export function sheetGroupsOf(
  sheets: readonly DrawnSheet[],
  noWiring: boolean,
): readonly SheetGroup[] {
  return DRAWING_GROUPS.map((group) => ({
    group,
    sheets: sheets.flatMap((sheet, nth) =>
      drawingGroupOf(sheet.code) === group ? [{ sheet, nth }] : [],
    ),
  })).filter(({ group, sheets: own }) => own.length > 0 || (group === 'electrical' && noWiring));
}
