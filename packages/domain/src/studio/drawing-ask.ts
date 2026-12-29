import type { FormatPack } from '../format/pack';
import { coverPlaceOf, type PlaceTold } from './drawing-place';
import type { DrawingAsk } from './drawing-set';

/** A design with its site and its market, as a screen and a server have them. */
export interface DrawnFor
  extends Pick<DrawingAsk, 'document' | 'facts' | 'mount' | 'site' | 'wired' | 'legs' | 'yearKwh'> {
  readonly formats: Pick<FormatPack, 'drawings' | 'panels' | 'steel'>;
  readonly weather: PlaceTold;
  /** `null`: nobody is named; for the installer, its company is not read. */
  readonly customer: string | null;
  readonly designer: string | null;
  readonly installer: string | null;
}

/** What the drawings of a design are asked with: a screen and a server that know the same ask the same. */
export function drawingAskOf(of: DrawnFor): DrawingAsk {
  const { formats, weather, customer, designer, installer, ...design } = of;
  const { drawings, panels, steel } = formats;
  return {
    ...design,
    ...{ panels, standards: drawings.standards, signs: drawings.signs },
    latitude: design.site.pin?.latitude ?? 0,
    wayInM: steel.walkway.rule?.wayIn?.widthM ?? null,
    place: coverPlaceOf(weather, design.document.steel?.land, steel.fixingSizes.seaWasherKm),
    project: customer,
    people: { customer, designer, installer },
  };
}
