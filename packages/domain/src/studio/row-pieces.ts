import type { RowLay } from './panel-rows';
import type { PanelRow } from './panels';

/**
 * What became of a row: the rows that stand in its place, each with the first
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

/** A way as it is seen from above. */
type Flat = { readonly east: number; readonly north: number };

/** How far a step goes along a row and up its panels, each in metres on the panels. */
function sharesOf(step: Flat, one: Flat, up: Flat): readonly [number, number] {
  const turnOf = (way: Flat) => one.east * way.north - one.north * way.east;
  // Panels that stand upright go nowhere seen from above: what is left is square to the row.
  const other = Math.abs(turnOf(up)) < 1e-6 ? { east: -one.north, north: one.east } : up;
  const turn = turnOf(other) || 1;
  return [
    (step.east * other.north - step.north * other.east) / turn,
    (one.east * step.north - one.north * step.east) / turn,
  ];
}

/**
 * Where a piece starts on the row it was cut from, on `lay`, the row's own: a piece stands where its own
 * panels stood, so its middle tells which they were (`rowStretch`, `rowTiersLess`). A piece that kept
 * the row's id and its columns was moved or turned whole: it starts at the row's first column, however
 * far it went.
 */
export function rowStartOf(parent: PanelRow, piece: PanelRow, lay: RowLay): RowStart {
  const [side] = lay.sides;
  const step = {
    east: piece.at.east - parent.at.east,
    north: piece.at.north - parent.at.north,
  };
  const [alongM, upM] = side === undefined ? [0, 0] : sharesOf(step, side.along, side.up);
  const kept = piece.id === parent.id && piece.across === parent.across;
  const pitch = rowPitchM(lay);
  const column =
    kept || pitch <= 0 ? 0 : Math.round(alongM / pitch + (parent.across - piece.across) / 2);
  const less = parent.up - piece.up;
  // A tent stays where it is as its front tiers go, on both sides at once.
  const front =
    piece.form === 'tent' ? less : Math.round(upM / (lay.size.upM + lay.gapM) + less / 2);
  return { column, tier: less <= 0 ? 0 : Math.min(less, Math.max(0, front)) };
}

/** Each row in a row's place as a piece of it, on `lay`, the row's own. */
export function rowPiecesOf(
  parent: PanelRow,
  rows: readonly PanelRow[],
  lay: RowLay,
): readonly RowPiece[] {
  return rows.map((row) => ({ row, ...rowStartOf(parent, row, lay) }));
}
