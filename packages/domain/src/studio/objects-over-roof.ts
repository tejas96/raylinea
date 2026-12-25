import type { GroundPoint } from './ground';
import { objectPlanSize } from './object-families';
import { roofArea } from './roof-shape';
import type { ObjectKind } from './site-objects';

/**
 * A thing bigger than the roof it stands on: it covers more ground than the roof has, or is longer
 * than the roof is from any corner to any other. It may stand so (a person has the last word): the
 * sheet says it.
 */
export function objectOverRoof(
  thing: { readonly kind: ObjectKind; readonly width: number; readonly depth: number },
  corners: readonly GroundPoint[],
): boolean {
  const { width, depth } = objectPlanSize(thing);
  if (width * depth > roofArea(corners)) return true;
  const long = Math.max(width, depth);
  return corners.every((a, i) =>
    corners.slice(i + 1).every((b) => Math.hypot(b.east - a.east, b.north - a.north) < long),
  );
}
