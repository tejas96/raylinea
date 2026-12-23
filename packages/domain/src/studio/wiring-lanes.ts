/**
 * The cables of one inverter share the studio's path (`T-M05-006`, board `A4`) and hang side by side on it,
 * each in its own lane: the router keeps the room for them beside the case, and the scene draws them there.
 */

const LANE = { apartM: 0.045, allM: 0.36 } as const;

/** From one lane to the next where so many cables hang side by side. */
export const laneApartM = (cables: number): number =>
  Math.min(LANE.apartM, LANE.allM / Math.max(1, cables - 1));

/** How far the first and the last lane lie from the path. */
const lanesHalfM = (cables: number): number => ((cables - 1) * laneApartM(cables)) / 2;

/** A path down beside a case keeps this far from it, and its nearest cable at least this far. */
const BESIDE_M = { path: 0.12, clear: 0.06 } as const;

/** From the side of a case to the path its cables come down on. */
export const besideCaseM = (cables: number): number =>
  Math.max(BESIDE_M.path, BESIDE_M.clear + lanesHalfM(cables));

/** From the side of a case to the far side of its cables: nothing else hangs in there. */
export const cablesReachM = (cables: number): number => besideCaseM(cables) + lanesHalfM(cables);

/** A string comes with its plus and its minus, and one cable goes on to the grid's side. */
export const cablesOfBox = (strings: number): number => strings * 2 + 1;
