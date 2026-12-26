import type { StudioDocument } from './document';
import { roofSidesOf } from './roof-kind';
import type { StairsPlace } from './roof-stairs';

/** The stairs as a person sets them: placed, taken away, or their question passed over. */

/** The stairs placed by a person: only that side holds them. */
export function stairsPlaced(document: StudioDocument, place: StairsPlace): StudioDocument {
  const roofs = document.roofs.map((roof, index) => {
    const had = roofSidesOf(roof).some((side) => side.stairsAt !== undefined);
    if (!had && index !== place.roof) return roof;
    const sides = roofSidesOf(roof).map((side, i) => {
      const { stairsAt: _at, stairsBy: _by, ...rest } = side;
      return index === place.roof && i === place.side
        ? { ...rest, stairsAt: place.atM, stairsBy: 'person' as const }
        : rest;
    });
    return { ...roof, sides };
  });
  return { ...document, roofs };
}

/**
 * The stairs a person placed, taken away with their clear path: a stair room's own guess stands again, and
 * with none the bar asks again, unless it was passed over. No panel is put on the ground it frees.
 */
export function stairsCleared(document: StudioDocument): StudioDocument {
  const roofs = document.roofs.map((roof) => {
    if (!roofSidesOf(roof).some((side) => side.stairsAt !== undefined)) return roof;
    const sides = roofSidesOf(roof).map(({ stairsAt: _at, stairsBy: _by, ...rest }) => rest);
    return { ...roof, sides };
  });
  return { ...document, roofs };
}

/** "Where do the stairs reach the roof?" passed over: it is not asked again. */
export function stairsPassed(document: StudioDocument): StudioDocument {
  return { ...document, stairsSkipped: true };
}
