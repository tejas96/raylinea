import type { StudioDocument } from './document';
import { objectPlacesAfter } from './object-places';
import { ownPictureRemoved } from './own-picture-acts';
import { panelsToCentimetre } from './panel-places';
import type { RoofFacts } from './roof-levels';
import { withRiders } from './roof-riders';
import { objectToCentimetre } from './site-objects';
import { steelToCentimetre } from './steel-places';
import { wiringToCentimetre } from './wiring-places';

/**
 * The drawing a copy of a design starts with (`T-M05-004`): its roofs, what stands on them, its
 * panels, its steel, its wiring and the site's answers. The company's own photo and plan stay with the design they
 * were added to, so a design shown on its own photo is copied as it lies on the sky picture. An
 * engineer's sign is never copied: it is not kept in the document (`T-M05-005`).
 */
export function drawingCopied(document: StudioDocument, facts: RoofFacts): StudioDocument {
  const off = withRiders(document, ownPictureRemoved(document));
  const { ownPicture: _photo, plan: _plan, ...copy } = objectPlacesAfter(document, off, facts);
  // Kept to the centimetre as a save keeps them: what rode with a roof did not land on one.
  return {
    ...copy,
    ...(copy.objects === undefined ? {} : { objects: copy.objects.map(objectToCentimetre) }),
    ...(copy.panels === undefined ? {} : { panels: panelsToCentimetre(copy.panels) }),
    ...(copy.steel === undefined
      ? {}
      : { steel: steelToCentimetre(copy.steel, copy.panels?.rows ?? []) }),
    ...(copy.wiring === undefined ? {} : { wiring: wiringToCentimetre(copy.wiring) }),
  };
}
