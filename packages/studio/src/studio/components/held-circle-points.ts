import type { HeldCircle } from '@raylinea/domain';
import { pointText } from './roof-marks-place';

/** A held length's circle as a closed line of ground points, fine enough to read as round. */
const CIRCLE_STEPS = 72;
export function circlePoints({ centre, metres }: HeldCircle): string {
  return Array.from({ length: CIRCLE_STEPS }, (_, i) => {
    const turn = (i / CIRCLE_STEPS) * 2 * Math.PI;
    return pointText({
      east: centre.east + metres * Math.cos(turn),
      north: centre.north + metres * Math.sin(turn),
    });
  }).join(';');
}
