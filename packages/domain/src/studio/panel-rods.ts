import type { GroundPoint } from './ground';
import { squareRound } from './panel-quads';

/** The ground a lightning rod takes (`T-M05-004`, S35): its foot. */
const ROD_HALF_M = 0.15;
/** How wide the rod itself is. */
const ROD_WIDE_M = 0.06;
/**
 * The shade model reads the roof in cells of a quarter metre, so a rod thinner than one would be missed:
 * it casts as a block as wide as its foot that stops as much of the sun as the rod does.
 */
export const ROD_OPACITY = ROD_WIDE_M / (2 * ROD_HALF_M);

/** Kept free round a rod: room for its base, and the gap a strike must not jump. */
export const ROD_KEEPS_M = 0.5;

/** The block it casts as, and the ground no panel may stand on. */
export const rodRing = (at: GroundPoint) => squareRound(at, ROD_HALF_M);
export const rodKeeps = (at: GroundPoint) => squareRound(at, ROD_KEEPS_M);
