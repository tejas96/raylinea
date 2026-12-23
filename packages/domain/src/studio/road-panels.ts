import type { GroundPoint } from './ground';
import { type RoadCamera, type RoadScreenPoint, roadScreenOf } from './road-camera';
import { type RoadBody, roadHides } from './road-outline';
import type { ModelPoint } from './roof-scene';

/**
 * The design's panels on a street photo (plan §10, part i): each one whose glass
 * looks at the lens and that no house stands before. From the street a flat roof hides its own panels
 * behind its wall, as it would on site; a slope that faces the street shows them.
 */

/** A panel, or a whole table of them: its corners in turn, seen from the side of its glass. */
export type RoadPanel = readonly ModelPoint[];

/** Which way the glass looks, as twice its area on each plane. */
function facingOf(ring: RoadPanel): { east: number; north: number; up: number } {
  const way = { east: 0, north: 0, up: 0 };
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length] as ModelPoint;
    way.east += (a.north - b.north) * (a.up + b.up);
    way.north += (a.up - b.up) * (a.east + b.east);
    way.up += (a.east - b.east) * (a.north + b.north);
  });
  return way;
}

const middleOf = (ring: RoadPanel): ModelPoint => {
  const mean = (of: (at: ModelPoint) => number) =>
    ring.reduce((sum, at) => sum + of(at), 0) / ring.length;
  return { east: mean((at) => at.east), north: mean((at) => at.north), up: mean((at) => at.up) };
};

/** The panels the photo shows, each as its corners on the screen. */
export function roadPanelsOnPhoto(
  camera: RoadCamera,
  panels: readonly RoadPanel[],
  roofs: readonly RoadBody[],
): readonly (readonly RoadScreenPoint[])[] {
  return panels.flatMap((ring) => {
    const middle = middleOf(ring);
    const way = facingOf(ring);
    const to: GroundPoint & { up: number } = {
      east: camera.east - middle.east,
      north: camera.north - middle.north,
      up: camera.heightM - middle.up,
    };
    // The glass is the side that looks up.
    const sign = way.up < 0 ? -1 : 1;
    const seen = sign * (way.east * to.east + way.north * to.north + way.up * to.up) > 0;
    if (!seen || roadHides(camera, middle, middle.up, roofs)) return [];
    const corners = ring.map((at) => roadScreenOf(camera, at));
    return corners.some((at) => at === null) ? [] : [corners as readonly RoadScreenPoint[]];
  });
}
