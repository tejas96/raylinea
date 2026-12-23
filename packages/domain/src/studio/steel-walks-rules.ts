import type { WalkwayBuild, WalkwayRule } from '../format/steel-facts';
import { ladderGuardOf } from '../format/walkway-rules';
import type { GroundPoint } from './ground';
import { distanceToSegment } from './roof-shape';
import type { WALK_GUARDS } from './steel-ground';
import { sidesOf, type WalkRoof } from './steel-walks-site';

/**
 * The market's rules for a walkway's edges and its way up: when a rail is asked,
 * where a fall is measured to the ground, what a tall ladder takes, and what a slope asks. A market
 * with no rule assumes nothing: each answer then says so.
 */

/** Whether a rail is asked at an edge, and from which rule. */
export type WalkRailAsk =
  | { readonly kind: 'asked'; readonly fromM: number | null; readonly source: string }
  | { readonly kind: 'not_asked' }
  /** The market's pack names no walkway rule: "Check your country's rule". */
  | { readonly kind: 'no_rule' };

/** A fall this small is no fall: a walkway on the floor. */
const NO_FALL_M = 0.01;

/**
 * Whether the rule asks a rail where a person may fall `fallM`, standing `edgeM` from an open roof edge
 * (`null`: none near).
 */
export function walkRailAsked(
  fallM: number,
  edgeM: number | null,
  rule: WalkwayRule | null,
): WalkRailAsk {
  if (rule === null) return { kind: 'no_rule' };
  const { railFromM, railNearEdgeM, source } = rule;
  if (railFromM !== null && fallM > NO_FALL_M && fallM >= railFromM)
    return { kind: 'asked', fromM: railFromM, source };
  if (railNearEdgeM !== null && edgeM !== null && edgeM <= railNearEdgeM)
    return { kind: 'asked', fromM: null, source };
  return { kind: 'not_asked' };
}

/** The rail a rule asks over a fall: its least height, higher over a long fall. */
export function walkRailHeightOf(fallM: number, rule: WalkwayRule | null): number | null {
  if (rule === null) return null;
  const high = rule.topRailHigh;
  return high !== null && fallM > high.fallOverM ? high.leastM : rule.topRailM.least;
}

/** What a ladder of `climbM` takes: nothing, a cage, or a fall-arrest line where the market asks one. */
export function walkGuardOf(
  climbM: number,
  rule: WalkwayRule | null,
  build: Pick<WalkwayBuild, 'guard'>,
): (typeof WALK_GUARDS)[number] {
  if (rule === null) return 'none';
  return climbM >= ladderGuardOf(rule).fromM ? build.guard : 'none';
}

/** What a slope asks of a walkway on it: cleats on its treads, steps, a rail beside it. */
export function walkSlopeOf(
  slopeDeg: number,
  build: Pick<WalkwayBuild, 'cleatsFromDeg' | 'stepsFromDeg' | 'railBesideFromDeg'>,
) {
  return {
    cleats: slopeDeg > build.cleatsFromDeg,
    steps: slopeDeg > build.stepsFromDeg,
    railBeside: slopeDeg > build.railBesideFromDeg,
  };
}

/** The open edges of a roof: sides with no wall as high as a rail. */
function openSides(roof: WalkRoof, railM: number) {
  return sidesOf(roof.ring).filter((_, side) => (roof.walls[side] ?? 0) < railM);
}

/**
 * The fall beside a point of a walkway standing `heightM` over the floor: to the floor, or to the ground
 * where the point is nearer an open edge than the market's distance (the rule's, else `edgeNearM`).
 * `edgeM` is how far the nearest open edge stands; `null` with none.
 */
export function walkFallAt(
  at: GroundPoint,
  heightM: number,
  roof: WalkRoof,
  rule: WalkwayRule | null,
  build: Pick<WalkwayBuild, 'edgeNearM'>,
): { readonly fallM: number; readonly toGround: boolean; readonly edgeM: number | null } {
  // A wall as high as the rule's least rail stops the fall; with no rule, the commonest least, 0.9 m.
  const railM = rule?.topRailM.least ?? FALLBACK_RAIL_M;
  const edgeM = openSides(roof, railM).reduce<number | null>((least, [a, b]) => {
    const far = distanceToSegment(at, a, b);
    return least === null || far < least ? far : least;
  }, null);
  const nearM = rule?.edgeFallToGroundM ?? rule?.railNearEdgeM ?? build.edgeNearM;
  const toGround = edgeM !== null && edgeM <= nearM;
  return { fallM: heightM + (toGround ? roof.upM : 0), toGround, edgeM };
}
/** IS 4912's least top rail: a wall this high counts as a rail where no rule names one. */
const FALLBACK_RAIL_M = 0.9;
