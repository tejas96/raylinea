import type { Roof } from './document';
import { roofFormOf } from './roof-built';
import { formSides, longestSide } from './roof-forms';
import type { RoofFacts } from './roof-levels';
import { ROOF_NUMBER_SPECS, type RoofNumber, type RoofNumberSpec } from './roof-numbers';
import { reachAcrossM } from './roof-profile';

/**
 * How much of a shape's own number a roof has room for: a raised middle is no wider than the roof is
 * deep, and a slope that breaks past the ridge never breaks.
 */

/** The side a strip roof is measured from: the one it stores, else its longest. */
export function measuredFrom(roof: Roof, facts: RoofFacts): number {
  return roofFormOf(roof, facts).side ?? longestSide(roof.corners);
}

/** The most a number can be on this roof, in metres; `null` where the roof's size does not limit it. */
function roomOf(roof: Roof, key: RoofNumber, facts: RoofFacts): number | null {
  if (key === 'raised_width') return reachAcrossM(roof.corners, measuredFrom(roof, facts));
  if (key !== 'break_in') return null;
  const depths = formSides(roof.corners, roofFormOf(roof, facts)).flatMap((side, i) =>
    side.gable ? [] : [reachAcrossM(roof.corners, i)],
  );
  return depths.length === 0 ? null : Math.min(...depths) / 2;
}

const CENTIMETRES = 100;
const downToCm = (metres: number) => Math.floor(metres * CENTIMETRES + 1e-6) / CENTIMETRES;

/** A number's ends on this roof, and what a value it has no room for is built as; `null` where it is built as set. */
export function numberRoom(
  roof: Roof,
  key: RoofNumber,
  facts: RoofFacts,
): Pick<RoofNumberSpec, 'slide' | 'typed'> & {
  readonly builtAs: (value: number) => number | null;
} {
  const { slide, typed } = ROOF_NUMBER_SPECS[key];
  const room = roomOf(roof, key, facts);
  if (room === null) return { slide, typed, builtAs: () => null };
  const built = downToCm(room);
  // At the ridge itself the upper slope is gone: a break leaves it one step of roof.
  const most = Math.max(typed.min, key === 'break_in' ? downToCm(room - slide.step) : built);
  return {
    slide: { ...slide, max: Math.min(slide.max, Math.max(most, slide.min + slide.step)) },
    typed: { ...typed, max: Math.min(typed.max, most) },
    builtAs: (value) => (value > built ? built : null),
  };
}
