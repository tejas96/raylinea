import type { SteelJointFacts } from '../format/steel-joint-facts';
import type { SteelHole } from './steel-holes';
import type { PieceMark } from './steel-piece-marks';

/**
 * The holes of a piece that stand too near an end of it or each other to be drilled as they are: two parts came to
 * one place, by a hand or where a bar had no better place to join. Water and vent holes carry nothing, so they are
 * not looked at.
 */

/** Two holes on one side keep at least this many holes of steel between their middles. */
const BETWEEN_HOLES = 2;
/** Places are whole millimetres: a hole can stand this much nearer than it was made. */
const ROUNDED_MM = 1;

/** How far a hole reaches along the piece past the round hole at its middle. */
const reachOf = ({ slot }: SteelHole): number => (slot === undefined ? 0 : (slot[1] - slot[0]) / 2);

const nearEnd = (hole: SteelHole, cutMm: number, holes: number): boolean =>
  Math.min(hole.atMm, cutMm - hole.atMm) - reachOf(hole) < holes * hole.mm - ROUNDED_MM;

function nearOther(one: SteelHole, other: SteelHole): boolean {
  const apart = Math.abs(one.atMm - other.atMm) - reachOf(one) - reachOf(other);
  if (one.side !== other.side) {
    // Two bolts right through a tube, one each way, meet in the middle of it.
    const meet = one.through === true && other.through === true;
    return meet && apart < Math.max(one.mm, other.mm) - ROUNDED_MM;
  }
  const mm = Math.hypot(Math.max(0, apart), one.acrossMm - other.acrossMm);
  return mm < BETWEEN_HOLES * Math.max(one.mm, other.mm) - ROUNDED_MM;
}

/** Whether a piece has holes that are too near an end of it, or too near each other. */
export function holesTooNear(
  { holes, cutMm }: Pick<PieceMark, 'holes' | 'cutMm'>,
  { edgeHoles }: Pick<SteelJointFacts, 'edgeHoles'>,
): boolean {
  const bolted = holes.filter(({ drain, vent }) => drain !== true && vent !== true);
  return bolted.some(
    (hole, i) =>
      nearEnd(hole, cutMm, edgeHoles.rolled) ||
      bolted.slice(i + 1).some((other) => nearOther(hole, other)),
  );
}
