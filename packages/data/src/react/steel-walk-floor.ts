import type { GroundPoint } from '@raylinea/domain';
import { type SteelWalkFloor, steelWalkStep } from '@raylinea/domain';

/**
 * Where a tap of the walk under the panels takes the eye: as far towards it as a
 * floor goes, so a wall stops the walk at its face (`steelWalkStep`); `null`: nowhere to go.
 */
export function steelWalkTo(
  floors: readonly SteelWalkFloor[],
  from: GroundPoint,
  to: GroundPoint,
): { readonly at: GroundPoint; readonly upM: number } | null {
  const step = steelWalkStep(floors, from, to);
  return step === null ? null : { at: step.at, upM: step.floor.upM };
}
