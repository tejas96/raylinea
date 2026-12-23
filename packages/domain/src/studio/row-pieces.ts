import type { RowLay } from './panel-rows';
import type { PanelRow } from './panels';

/**
 * What became of a row (`T-M05-005`, `T-M05-006`): the rows that stand in its place, each with the first
 * of the row's columns it holds. What is measured along a row or numbers its panels — the steel's leg
 * lines, the wiring's strings — goes to the piece that holds it by these alone, never by a guess after.
 */

/** Where a piece starts on the row it was cut from. */
export interface RowStart {
  /** Its first column there, as a person counts them from the row's first end. */
  readonly column: number;
  /** Its front tier there. */
  readonly tier: number;
}

/** A piece of a row. */
export interface RowPiece extends RowStart {
  readonly row: PanelRow;
}

/** A row that changed, and what stands in its place: nothing where it went. */
export interface RowChange {
  readonly parent: PanelRow;
  readonly pieces: readonly RowPiece[];
}

/** From one panel's edge to the next one's, along a row. */
export const rowPitchM = ({ size, gapM }: RowLay): number => size.alongM + gapM;

/**
 * The first column of a piece on the row it was cut from: a piece stands where its own columns stood, so
 * its middle tells which they were (`rowStretch`).
 */
function columnOfPiece(parent: PanelRow, piece: PanelRow, lay: RowLay): number {
  const pitch = rowPitchM(lay);
  const along = lay.sides[0]?.along;
  const flat = along === undefined ? 0 : along.east ** 2 + along.north ** 2;
  if (along === undefined || flat === 0 || pitch <= 0) return 0;
  const by =
    ((piece.at.east - parent.at.east) * along.east +
      (piece.at.north - parent.at.north) * along.north) /
    flat;
  return Math.round(by / pitch + (parent.across - piece.across) / 2);
}

/**
 * Each row in a row's place as a piece of it, on `lay`, the row's own. A piece that kept the row's id
 * and its columns was moved or turned whole: it starts where the row started, however far it went.
 */
export function rowPiecesOf(
  parent: PanelRow,
  rows: readonly PanelRow[],
  lay: RowLay,
): readonly RowPiece[] {
  return rows.map((row) => ({
    row,
    column:
      row.id === parent.id && row.across === parent.across ? 0 : columnOfPiece(parent, row, lay),
    tier: 0,
  }));
}
