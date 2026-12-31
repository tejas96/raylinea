import type { StudioDocument } from './document';
import { type GroundPoint, savedPoint } from './ground';
import { roofMovesOf } from './objects-ride';
import { sizedMoveOn } from './panels-ride';
import { placesShownOf } from './picture-places';
import type { PicturePlace } from './pictures';
import {
  type GroundSpot,
  minus,
  plus,
  shiftsAfterSteps,
  shiftsBy,
  wiringPlaced,
} from './wiring-places';

/**
 * The wiring follows its roofs and its picture, as the panels do (`panels-ride.ts`): through
 * a roof moved whole, a first true length and a switch of the picture.
 */

/**
 * The design after a change, its wiring gone with each roof that moved whole; what stands on the ground
 * stays. A change that placed the wiring itself is left as it is.
 */
export function wiringRiding(before: StudioDocument, after: StudioDocument): StudioDocument {
  const { wiring } = after;
  if (wiring === undefined || wiring !== before.wiring || before.roofs === after.roofs)
    return after;
  const moves = roofMovesOf(before, after);
  if (moves.size === 0) return after;
  return { ...after, wiring: wiringPlaced(wiring, { roof: (id) => moves.get(id) }) };
}

/**
 * The design with the wiring's places on `roofs` stretched with them by a first true length; with
 * `withGround`, those on the ground too, on the picture on screen alone.
 */
export function wiringSizedWith(
  document: StudioDocument,
  roofs: ReadonlySet<string>,
  scaled: (point: GroundPoint) => GroundPoint,
  withGround: boolean,
): StudioDocument {
  const { wiring } = document;
  if (wiring === undefined) return document;
  const ground = ({ at, shiftBy }: GroundSpot): GroundSpot => {
    const now = scaled(at);
    return { at: now, shiftBy: shiftsAfterSteps(shiftBy, () => minus(now, at)) };
  };
  const roof = sizedMoveOn(roofs, scaled);
  const moves = withGround ? { roof, ground } : { roof };
  return { ...document, wiring: wiringPlaced(wiring, moves) };
}

/**
 * The design with its wiring's things at their places on `place`, where the shade model reads them: each
 * on a roof goes `by` its roof's shift; each on the ground stands at the place it had there, else where
 * the roofs say. Read, never stored.
 */
export function wiringAtPlaces(
  document: StudioDocument,
  place: PicturePlace,
  by: ReadonlyMap<string, GroundPoint>,
  guess: () => GroundPoint,
): Pick<StudioDocument, 'wiring'> {
  const { wiring } = document;
  if (wiring === undefined) return {};
  if (place === placesShownOf(document)) return { wiring };
  return { wiring: wiringPlaced(wiring, movesOnto(document, place, by, guess())) };
}

/** How each of the wiring's things goes to its place on `place`; `elsewhere`: where the roofs say its ground is. */
export function movesOnto(
  document: StudioDocument,
  place: PicturePlace,
  by: ReadonlyMap<string, GroundPoint>,
  elsewhere: GroundPoint,
) {
  const opened = document.shiftBy?.[place] !== undefined;
  return {
    roof: (id: string) => {
      const shift = by.get(id);
      return shift && { place: (at: GroundPoint) => plus(at, shift), turnDeg: 0 };
    },
    ground: ({ at, shiftBy }: GroundSpot): GroundSpot => ({
      at: plus(at, (opened ? shiftBy?.[place] : undefined) ?? elsewhere),
      shiftBy,
    }),
  };
}

/** A switch of the picture on screen, as the wiring's things on the ground follow it. */
interface PictureSwitch {
  readonly from: PicturePlace;
  readonly to: PicturePlace;
  /** Whether the person opened a picture before the switch. */
  readonly opened: (place: PicturePlace) => boolean;
  /** Where the roofs say the ground of the picture picked lies, from the one left. */
  readonly guess: GroundPoint;
}

/**
 * The design after a switch of its picture: each thing its wiring has on the ground goes to its place on
 * the picture picked, the one it had there, else where the roofs say; the picture left keeps where it
 * stood, so a switch back puts it where it was (`objectsSwitched` does the same for the things).
 */
export function wiringSwitched(
  document: StudioDocument,
  { from, to, opened, guess }: PictureSwitch,
): StudioDocument {
  const { wiring } = document;
  if (wiring === undefined) return document;
  const ground = ({ at, shiftBy }: GroundSpot): GroundSpot => {
    const now = savedPoint(plus(at, (opened(to) ? shiftBy?.[to] : undefined) ?? guess));
    const step = minus(now, at);
    return {
      at: now,
      shiftBy: shiftsBy(shiftBy, (place, shift) => {
        if (place === to) return undefined;
        if (place === from) return savedPoint(minus({ east: 0, north: 0 }, step));
        return shift === undefined || !opened(place) ? undefined : savedPoint(minus(shift, step));
      }),
    };
  };
  return { ...document, wiring: wiringPlaced(wiring, { roof: () => undefined, ground }) };
}
