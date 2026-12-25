import { MM_PER_M } from '../format/measurement';
import { compassOf } from './compass';
import type { StudioDocument } from './document';
import { PANEL_SIDE_MIN_MM } from './panels';
import type { RoofShape } from './roof-material';
import { roofNameOf } from './roof-names';
import type { SlopeWay, WayAt } from './roof-sheet-rows';
import type { RoofsWorked } from './roof-worked';
import { roofSidesOf as groundSidesOf } from './roof-zones';

/** What a roof's sheet and a side's sheet both read of a roof. */

/** The shapes whose slope runs one way, from their low side. */
export const ONE_WAY: readonly RoofShape[] = ['shed', 'monitor', 'curved', 'butterfly'];

export const nameOf = (document: StudioDocument, index: number) =>
  roofNameOf(document, index) ?? { kind: 'roof' as const, number: index + 1 };

/** The narrowest ground any panel lies on, in metres. */
const LEAST_GROUND_M = PANEL_SIDE_MIN_MM / MM_PER_M;

/** Inside roof `index`'s edge gaps no ground is left that the smallest panel lies on. */
export const gapLeavesNone = ({ setbacks }: RoofsWorked, index: number): boolean =>
  (setbacks[index] ?? []).every(
    (ring) =>
      groundSidesOf(ring.map(({ east, north }) => [east, north] as const)).shortM < LEAST_GROUND_M,
  );

/** The ways a sloped roof's faces look, the biggest face first, each way once. */
export function wayOf(built: NonNullable<RoofsWorked['built'][number]>): SlopeWay {
  const faces = built.faces
    .filter((face) => !face.upper)
    .slice()
    .sort((a, b) => b.areaM2 - a.areaM2);
  // Each way once, at the way its biggest face runs down.
  const ways: WayAt[] = [];
  for (const face of faces) {
    const way = compassOf(face.downDeg);
    const bearing = Math.round(((face.downDeg % 360) + 360) % 360) % 360;
    if (!ways.some((each) => each.way === way)) ways.push({ way, bearing });
  }
  const [only] = ways;
  if (ways.length === 1 && only !== undefined) return { kind: 'down', ...only };
  return { kind: 'faces', ways };
}
