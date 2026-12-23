import type { GroundPoint } from './ground';
import { distanceToSegment, pointInside } from './roof-shape';

/**
 * The walk under the panels: the eye stands at a person's height over the floor,
 * walks only where a floor goes and stops at a wall's face; a walk-under row with less free height
 * than the market's subsidy asks is offered raised by the gap, up to the next 5 cm.
 */
export const STEEL_WALK = {
  /** The eye over the floor, m. */
  eyeM: 1.65,
  /** A row is raised by whole steps of this, m. */
  raiseStepM: 0.05,
  /** A tap past a wall walks as far as the floor goes towards it, tried in this many steps. */
  steps: 24,
} as const;

/** A floor a person may walk on: inside its outline, each side's wall kept this far off, at its height. */
export interface SteelWalkFloor {
  readonly ring: readonly GroundPoint[];
  readonly inM: readonly number[];
  readonly upM: number;
}

/** The floor under a point where a person may stand: inside a roof and clear of each of its walls. */
export function steelWalkFloorAt(
  floors: readonly SteelWalkFloor[],
  at: GroundPoint,
): SteelWalkFloor | null {
  return (
    floors.find(
      (floor) =>
        pointInside(at, floor.ring) &&
        floor.ring.every((p, side) => {
          const q = floor.ring[(side + 1) % floor.ring.length] as GroundPoint;
          return distanceToSegment(at, p, q) >= (floor.inM[side] ?? 0);
        }),
    ) ?? null
  );
}

/** A walk from `from` towards `to`: as far as a floor goes, so a wall stops it at its face; `null`: nowhere. */
export function steelWalkStep(
  floors: readonly SteelWalkFloor[],
  from: GroundPoint,
  to: GroundPoint,
): { readonly at: GroundPoint; readonly floor: SteelWalkFloor } | null {
  for (let step = STEEL_WALK.steps; step >= 1; step--) {
    const k = step / STEEL_WALK.steps;
    const at = {
      east: from.east + (to.east - from.east) * k,
      north: from.north + (to.north - from.north) * k,
    };
    const floor = steelWalkFloorAt(floors, at);
    if (floor !== null) return { at, floor };
  }
  return null;
}

/** A metre's ten-thousandth: a free height that matches the asked one to it is not short. */
const SLACK_M = 1e-4;

/**
 * How much a row must rise for the free height under its lowest steel to reach `askedM`, up to the next
 * whole step; `null` where it needs none or nothing is asked.
 */
export function steelRaiseOf(freeM: number | null, askedM: number | null): number | null {
  if (freeM === null || askedM === null || freeM >= askedM - SLACK_M) return null;
  const steps = Math.ceil((askedM - freeM) / STEEL_WALK.raiseStepM - SLACK_M);
  return Math.round(steps * STEEL_WALK.raiseStepM * 1000) / 1000;
}
