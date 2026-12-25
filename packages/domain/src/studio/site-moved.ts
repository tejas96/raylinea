import type { Coordinate } from '../format/areas';
import { EMPTY_STUDIO_DOCUMENT, type StudioDocument } from './document';
import { foundKeyMoved } from './found-things';
import { type GroundPoint, groundOf } from './ground';
import { objectShiftsStepped } from './object-places';
import { panelsPlaced } from './panel-places';
import { panelsCleared, panelsHoldPlace } from './panels-ride';
import { placesShownOf, shiftsStepped, straightDownShown } from './picture-places';
import type { PicturePlace } from './pictures';
import { pastReach } from './roof-check';
import { roofPlaced } from './roof-move';
import { ridersPastReach } from './roof-riders';
import { steelPlaced } from './steel-places';
import { steelCleared, steelHoldsPlace, steelKeptInStep } from './steel-ride';
import { shiftsAfterSteps, wiringPlaced } from './wiring-places';

/**
 * How far the pin may move and still be the same site, in metres: a fix onto the right house. The
 * old spot then still lies on the sky picture's surround round the new pin (about 180 m across), so every
 * roof stays where it was drawn. Further, the pin names another site: its roofs would lie off the
 * map, where the camera never goes.
 */
export const PIN_FIX_REACH_M = 75;

/**
 * What the site's drawings become when its pin moves: each design's document, or `null` where it
 * is not written; `refused` when roofs would be left behind and the person was not asked yet.
 */
export type DrawingsAfterPinMove =
  | { readonly kind: 'refused' }
  | { readonly kind: 'done'; readonly documents: readonly (StudioDocument | null)[] };

const samePin = (left: Coordinate, right: Coordinate) =>
  left.latitude === right.latitude && left.longitude === right.longitude;

/**
 * A roof is stored in metres from the pin, on a picture stretched about the pin by `pictureScale`
 * (`roof-length.ts`), so a fixed pin carries every roof back by its shift, stretched the same:
 * each roof stays on the house it was drawn on. `null` when a corner would leave the site's reach.
 */
function drawingMovedBy(document: StudioDocument, shift: GroundPoint): StudioDocument | null {
  const east = shift.east * document.pictureScale;
  const north = shift.north * document.pictureScale;
  const back = (c: GroundPoint) => ({ east: c.east - east, north: c.north - north });
  // The straight-down picture is in true metres: its places go back by the shift unstretched.
  const stepOf = (place: PicturePlace): GroundPoint =>
    place === 'straight_down' ? shift : { east, north };
  const shown = stepOf(placesShownOf(document));
  const stepped = (c: GroundPoint) => ({ east: c.east - shown.east, north: c.north - shown.north });
  const roofs = document.roofs.map((roof) => roofPlaced(roof, stepped));
  // What stands on and round the roofs lies in the roofs' places: it goes back with them. What was
  // found on the map keeps the map's true metres off a roof, and its key is counted from the new pin.
  const onMap = (c: GroundPoint) => ({ east: c.east - shift.east, north: c.north - shift.north });
  const objects = document.objects?.map((object) => {
    const step = object.found !== undefined && object.on === undefined ? onMap : stepped;
    return {
      ...object,
      at: step(object.at),
      ...(object.outline === undefined ? {} : { outline: object.outline.map(step) }),
      ...(object.found === undefined ? {} : { found: foundKeyMoved(object.found, shift) }),
    };
  });
  const settled = document.objectsSettled?.map((key) => foundKeyMoved(key, shift));
  // So do the panels on them, every roof's by the same step, the steel's places and the inverters'.
  const panels =
    document.panels === undefined
      ? undefined
      : panelsPlaced(document.panels, () => ({ place: stepped, turnDeg: 0 }));
  const steel =
    document.steel === undefined
      ? undefined
      : steelPlaced(document.steel, panels?.rows ?? [], () => ({ place: stepped, turnDeg: 0 }));
  // A shift points from the place on screen, gone back by `shown`; each picture goes by its own step.
  const past = (place: PicturePlace): GroundPoint => ({
    east: stepOf(place).east - shown.east,
    north: stepOf(place).north - shown.north,
  });
  const wiring =
    document.wiring === undefined
      ? undefined
      : wiringPlaced(document.wiring, {
          roof: () => ({ place: stepped, turnDeg: 0 }),
          ground: ({ at, shiftBy }) => ({
            at: stepped(at),
            shiftBy: shiftsAfterSteps(shiftBy, past),
          }),
        });
  if (
    roofs.some((roof) => roof.corners.some(pastReach)) ||
    ridersPastReach({ objects, panels, steel, wiring })
  ) {
    return null;
  }
  // A laid photo and plan lie on the same stretched ground as the roofs: they go back with them.
  const { ownPicture, plan } = document;
  // The rows went with their roofs, not by a hand: their steel stays in step.
  return steelKeptInStep(document, {
    ...document,
    roofs,
    ...(objects === undefined ? {} : { objects }),
    ...(settled === undefined ? {} : { objectsSettled: settled }),
    ...(panels === undefined ? {} : { panels }),
    ...(steel === undefined ? {} : { steel }),
    ...(wiring === undefined ? {} : { wiring }),
    // Each picture's places go back by its own step: a new `shiftBy`, so they are not kept.
    ...(document.shiftBy === undefined
      ? {}
      : {
          shiftBy: shiftsStepped(
            document,
            placesShownOf(document),
            (_, place) => past(place),
            (place) => document.shiftBy?.[place] !== undefined,
          ),
        }),
    ...(document.objectShiftBy === undefined
      ? {}
      : { objectShiftBy: objectShiftsStepped(document, past).objectShiftBy }),
    ...(ownPicture == null ? {} : { ownPicture: { ...ownPicture, at: back(ownPicture.at) } }),
    ...(plan == null ? {} : { plan: { ...plan, at: back(plan.at) } }),
  });
}

/**
 * Another site: nothing of the old place stays — its roofs and what they set on the picture, the
 * photo and plan laid on it, the stairs question passed over and the site's answers (the building
 * changed, the map's line-up, the floors), which would else turn the new site's heights off or lay
 * its scan off its roofs. The wiring goes whole: its air is the old place's, and a string of no panel is
 * none. A picked sky, straight-down or bare picture, how flat roofs wear, the
 * design's main panel and its steel frames stay: they are the person's choices, not facts of the
 * place; their own photo was the old place's.
 */
const drawingCleared = (document: StudioDocument): StudioDocument => ({
  ...EMPTY_STUDIO_DOCUMENT,
  picture: document.picture === 'own' ? null : document.picture,
  ...(straightDownShown(document) ? { linesOf: 'straight_down' as const } : {}),
  ...(document.flatRoofs === undefined ? {} : { flatRoofs: document.flatRoofs }),
  ...(document.panels === undefined ? {} : { panels: panelsCleared(document.panels) }),
  ...(document.steel === undefined ? {} : { steel: steelCleared(document.steel) }),
});

/**
 * A design holds something of its place: a roof, a thing, panels, steel, wiring, a laid photo or plan, or
 * the site's answers.
 */
const holdsPlace = (document: StudioDocument) =>
  document.roofs.length > 0 ||
  (document.objects?.length ?? 0) > 0 ||
  panelsHoldPlace(document) ||
  steelHoldsPlace(document) ||
  document.wiring !== undefined ||
  document.ownPicture != null ||
  document.plan != null ||
  document.site !== undefined ||
  document.stairsSkipped === true;

/** Whether a pin moved this far is still a fix of the same site's: what is drawn stays on its house. */
export function pinFixed(before: Coordinate, after: Coordinate): boolean {
  const { east, north } = groundOf(before, after);
  return Math.hypot(east, north) <= PIN_FIX_REACH_M;
}

/**
 * The drawings of every design of a site, after its pin moved from `before` to `after`. A first pin
 * or the same pin changes nothing. A fix keeps each roof, laid photo and plan on its house. A move
 * to another site clears all of the old place — once the person agreed (`removeRoofs`) where roofs
 * would go; until then it is `refused`.
 */
export function drawingsAfterPinMove(
  documents: readonly StudioDocument[],
  before: Coordinate | null,
  after: Coordinate,
  removeRoofs: boolean,
): DrawingsAfterPinMove {
  const drawnOn = (document: StudioDocument) => document.roofs.length > 0;
  if (before === null || samePin(before, after) || !documents.some(holdsPlace)) {
    return { kind: 'done', documents: documents.map(() => null) };
  }
  if (pinFixed(before, after)) {
    const shift = groundOf(before, after);
    const moved = documents.map((d) => (holdsPlace(d) ? drawingMovedBy(d, shift) : null));
    const lost = documents.some((d, i) => drawnOn(d) && moved[i] === null);
    if (!lost) return { kind: 'done', documents: moved };
  }
  // Only roofs are asked about: the rest of the old place means nothing on another site.
  if (!removeRoofs && documents.some(drawnOn)) return { kind: 'refused' };
  return {
    kind: 'done',
    documents: documents.map((d) => (holdsPlace(d) ? drawingCleared(d) : null)),
  };
}
