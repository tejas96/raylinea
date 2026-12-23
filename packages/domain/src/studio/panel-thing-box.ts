import type { GroundPoint } from './ground';
import { objectPlanSize } from './object-families';
import { objectKindOf, type SiteObject } from './site-objects';

/** The ground a thing covers on its own turn, `gapM` wider on every side (`T-M05-004`): a box, whatever its shape. */

const RADIANS = Math.PI / 180;

/** Half of its two sides, the gap with them. */
export function thingHalves(object: SiteObject, gapM: number) {
  const { width, depth } = objectPlanSize({
    kind: objectKindOf(object.kind),
    width: object.width.metres,
    depth: object.depth.metres,
  });
  return { w: width / 2 + gapM, d: depth / 2 + gapM };
}

/** A place beside its middle, along its own sides. */
export function besideThing(
  { at, turnDeg }: Pick<SiteObject, 'at' | 'turnDeg'>,
  along: number,
  back: number,
): GroundPoint {
  const turn = -turnDeg * RADIANS;
  return {
    east: at.east + along * Math.cos(turn) - back * Math.sin(turn),
    north: at.north + along * Math.sin(turn) + back * Math.cos(turn),
  };
}

export function thingBox(object: SiteObject, gapM: number): GroundPoint[] {
  const { w, d } = thingHalves(object, gapM);
  return [
    besideThing(object, -w, -d),
    besideThing(object, w, -d),
    besideThing(object, w, d),
    besideThing(object, -w, d),
  ];
}
