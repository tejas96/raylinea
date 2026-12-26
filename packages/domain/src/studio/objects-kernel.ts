/**
 * The Objects step's part of the studio kernel: the sunny spot for a thing, what the heights find on a roof,
 * the room for copies, and the shade a thing casts. The kernel's entry hands it on whole.
 */

export {
  bestSpotOf,
  type SunTakenInput,
  sunTakenMostOf,
  sunTakenOf,
} from './objects-best-spot';
export { buildingAt, bumpAt, foundObjectsOf } from './objects-found';
export type { FinderInput, FinderRoof } from './objects-found-reads';
export { roomForCopies, roomOn } from './objects-room';
export { OBJECT_PRISM_ROOF, type ObjectShade, objectShadeOf } from './objects-shade';
