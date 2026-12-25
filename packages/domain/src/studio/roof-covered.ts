import type { StudioDocument } from './document';
import { facesHeightAt } from './roof-cuts';
import { belongsTo, roofKindOf } from './roof-kind';
import { type RoofFacts, roofTopsM } from './roof-levels';
import type { RoofName } from './roof-names';
import type { RoofKind } from './roof-parts';
import { roofMiddle } from './roof-shape';
import { nameOf } from './roof-sheet-parts';
import type { RoofsWorked } from './roof-worked';

const CUT_OUT: ReadonlySet<RoofKind> = new Set(['hole', 'separate_part']);

/**
 * The sloped roof that covers roof `index`: a flat part no higher than the slope over it, so nothing
 * of it shows. `null` for a part that shows, for one cut out of the slope, and for a roof on no slope.
 */
export function coveredBy(
  document: StudioDocument,
  index: number,
  facts: RoofFacts,
  worked: RoofsWorked,
): RoofName | null {
  const roof = document.roofs[index];
  if (roof === undefined || worked.built[index] != null) return null;
  // A hole and a separate part are cut out of the slope: nothing of it lies over them.
  if (CUT_OUT.has(roofKindOf(roof))) return null;
  const holder = belongsTo(document, roof);
  const faces = holder === null ? undefined : worked.built[holder]?.faces;
  if (holder === null || faces === undefined) return null;
  const tops = roofTopsM(document, facts);
  const aboveEaveM = (tops[index] ?? 0) - (tops[holder] ?? 0);
  const covers = [...roof.corners, roofMiddle(roof.corners)].every(
    (point) => (facesHeightAt(faces, point) ?? Number.NEGATIVE_INFINITY) >= aboveEaveM,
  );
  return covers ? nameOf(document, holder) : null;
}
