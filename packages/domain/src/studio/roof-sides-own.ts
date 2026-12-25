import type { StudioDocument } from './document';
import { roofSidesOf } from './roof-kind';
import type { RoofFacts } from './roof-levels';
import { type RoofNumberShown, SIDE_FIELD, SIDE_NUMBERS, type SideNumber } from './roof-numbers';
import { sidesWith } from './roof-round';
import type { RoofSidesOwn, SideSheetRows } from './roof-sheet-rows';
import type { RoofsWorked } from './roof-worked';
import { sideSheetRowsOf } from './side-sheet-build';

/** Two values nearer than this read the same: half a centimetre, half a hundredth of a degree. */
const SAME = 0.005;

/** A side's row that holds each of its own numbers. */
const ROW: Record<SideNumber, (side: SideSheetRows) => RoofNumberShown | null> = {
  parapet_height: (side) => side.parapetHeight,
  setback: (side) => side.setback,
  overhang: (side) => side.overhang,
  slope: (side) => side.slope,
  eave: (side) => side.eave,
};

/**
 * The sides whose own number is another than the roof's, by number: the roof's sheet says so under its
 * row, so it never reads as true all round. A number a side has no use for now — the parapet of a side
 * another roof meets — is left out, and a round side counts once.
 */
export function sidesOwnOf(
  document: StudioDocument,
  index: number,
  facts: RoofFacts,
  worked: RoofsWorked,
  latitude: number,
): RoofSidesOwn {
  const roof = document.roofs[index];
  if (roof === undefined) return {};
  const holding = roofSidesOf(roof).flatMap((side, i) => {
    const holds = SIDE_NUMBERS.some((key) => side[SIDE_FIELD[key]] !== undefined);
    const rows =
      holds && sidesWith(roof, i)[0] === i
        ? sideSheetRowsOf(document, index, i, facts, worked, latitude)
        : null;
    return rows === null ? [] : [rows];
  });
  const own: { -readonly [K in keyof RoofSidesOwn]: RoofSidesOwn[K] } = {};
  for (const key of SIDE_NUMBERS) {
    const apart = holding.flatMap((side) => {
      const shown = ROW[key](side);
      if (shown === null || !shown.byPerson) return [];
      return Math.abs(shown.value - shown.system) < SAME
        ? []
        : [{ way: side.faces, value: shown.value }];
    });
    const [first] = apart;
    if (first !== undefined) {
      own[key] = { count: apart.length, only: apart.length === 1 ? first : null };
    }
  }
  return own;
}
