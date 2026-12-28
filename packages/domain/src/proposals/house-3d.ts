import type { Coordinate } from '../format/areas';
import { LOOK_FAMILIES, type LookFamily } from '../studio/roof-look-kinds';

/*
 * The 3D file of a customer's house, as the device that made the proposal writes it and the customer's page reads
 * it. The file is kept with the proposal for good, so what is said here of it is never said another way: a file of
 * today is read by every page after it.
 */

/** What stands in the file by a name of its own, for the page dresses it: the name is its material's. */
export const HOUSE_3D_SURFACES = [
  /** The ground, as one flat square under the whole house. */
  'ground',
  /** A roof's top that shows the same picture as the ground. */
  'photo',
  /** What stands near the house and is not drawn: it only throws its shade. */
  'shade',
  /** The glass of a panel, seen from both its sides. */
  'panel',
  /** A tank, a tree and the like: its paint mirrors a little of the sky. */
  'thing',
] as const;
export type House3dSurface = (typeof HOUSE_3D_SURFACES)[number];

/** The name of a surface that is dressed in one of the roof looks, whose pictures are the platform's own. */
export const HOUSE_3D_LOOK_NAMES = Object.fromEntries(
  LOOK_FAMILIES.map((family) => [family, `look:${family}`]),
) as Readonly<Record<LookFamily, string>>;

/** How a surface throws its shade, where that is not as it is drawn: beside its material. */
export interface House3dCast {
  /** It throws none: the sun goes through it, or what the scan saw there throws it. */
  readonly none?: true | undefined;
  /** It is thinner than a point of the shadow: a rope, a rail. */
  readonly thin?: true | undefined;
  /** Of a shape that stands there many times: each throws it this far past its edges, in metres, over the narrow gap to the next. */
  readonly pastM?: number | undefined;
}

declare const NEAR_PLACE: unique symbol;
/** A place near enough for the sun, and too far off to find the house by (`house3dPlaceOf`). */
export type House3dPlace = Coordinate & { readonly [NEAR_PLACE]: true };

/** What the file says of its house beside the shapes. */
export interface House3dFacts {
  /** The side it is looked at from first: from south to the east, in radians. */
  readonly turn: number;
  /** The middle of the house, and how far from there it reaches, in metres. */
  readonly middle: { readonly east: number; readonly north: number; readonly up: number };
  readonly reachM: number;
  /** The way its longest side runs, in radians from east toward north: its shadows are drawn off that line. */
  readonly way: number;
  /** Where on the earth it stands, for its sun: whoever has the link can read it. */
  readonly place: House3dPlace;
  readonly timeZone: string;
}

/** A hundredth of a degree is about a kilometre, and moves the sun by less than the eye sees. */
const PLACE_STEPS_PER_DEGREE = 100;
const near = (degrees: number) =>
  Math.round(degrees * PLACE_STEPS_PER_DEGREE) / PLACE_STEPS_PER_DEGREE;
export const house3dPlaceOf = ({ latitude, longitude }: Coordinate): House3dPlace =>
  ({ latitude: near(latitude), longitude: near(longitude) }) as House3dPlace;
