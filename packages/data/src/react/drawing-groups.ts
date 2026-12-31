import {
  DRAWING_GROUPS,
  type DrawingGroup,
  type DrawingReader,
  type DrawnSheet,
  drawingGroupOf,
  drawingsFor,
  signStandsOn,
  signsOnSheet,
} from '@raylinea/domain';
import type { ApprovalScreen } from './approval-view';
import type { DrawingsShown } from './drawings-view';

/** The sheets of one kind, each with its place in the set from 0. */
export interface SheetGroup {
  readonly group: DrawingGroup;
  readonly sheets: readonly { readonly sheet: DrawnSheet; readonly nth: number }[];
  /** What the design has not, so that every sheet of this kind is missing, or the one of the LA. */
  readonly missing: 'wiring' | 'steel' | 'la' | null;
}

/** What a kind of sheet waits for while the set has none of it: a sheet of the structure comes with the first steel made. */
function lackOf(group: DrawingGroup, noWiring: boolean): SheetGroup['missing'] {
  if (group === 'electrical' && noWiring) return 'wiring';
  return group === 'structure' ? 'steel' : null;
}

/** The sheets of a set by their kind. A kind with none is left out, unless it waits for something. */
export function sheetGroupsOf(
  sheets: readonly DrawnSheet[],
  { noWiring }: Pick<DrawingsShown, 'noWiring'>,
): readonly SheetGroup[] {
  return DRAWING_GROUPS.map((group): SheetGroup => {
    const own = sheets.flatMap((sheet, nth) =>
      drawingGroupOf(sheet.code) === group ? [{ sheet, nth }] : [],
    );
    if (own.length === 0) return { group, sheets: own, missing: lackOf(group, noWiring) };
    const noLa = group === 'electrical' && !own.some(({ sheet }) => sheet.code === 'E-06');
    return { group, sheets: own, missing: noLa ? 'la' : null };
  }).filter(({ sheets: own, missing }) => own.length > 0 || missing !== null);
}

/** The papers of a reader's set, each by its first sheet and that sheet's place in the whole set, from 0. */
export function papersOf(
  sheets: readonly DrawnSheet[],
  reader: DrawingReader,
): readonly { readonly sheet: DrawnSheet; readonly nth: number }[] {
  const own = drawingsFor(reader);
  return sheets.flatMap((sheet, nth) => {
    const isFirst = sheets.findIndex(({ code }) => code === sheet.code) === nth;
    const isTheirs = own.some((code) => code === sheet.code);
    return isFirst && isTheirs ? [{ sheet, nth }] : [];
  });
}

/** Whether the papers of a set say who signed: `all` or `some` of them, or `none`; `null`: it is not known. */
export function signsOnPapers(
  papers: ReturnType<typeof papersOf>,
  { names, signed }: Pick<ApprovalScreen, 'names' | 'signed'>,
): 'all' | 'some' | 'none' | null {
  if (names === null || signed === null) return null;
  if (!names) return 'none';
  const isWhole = papers.every(({ sheet: { code } }) =>
    signsOnSheet(code).every((kind) => {
      const sign = signed[kind];
      return sign !== null && signStandsOn(code, sign);
    }),
  );
  return isWhole ? 'all' : 'some';
}
