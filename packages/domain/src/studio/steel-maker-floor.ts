import { type Plane, upOn } from './roof-cuts';
import type { SteelFall, SteelRoofSite } from './steel-maker-input';

/** How a roof's floor falls: toward its drains, or one way, from where it stands highest. */

/** How far a point stands along the fall's measure: from a drain, or along the way it falls. */
export function fallOf(fall: Pick<SteelFall, 'down' | 'drains'>, e: number, n: number): number {
  if (fall.down !== null) return -(e * fall.down[0] + n * fall.down[1]);
  let near = Number.POSITIVE_INFINITY;
  for (const [x, y] of fall.drains) near = Math.min(near, Math.hypot(e - x, n - y));
  return Number.isFinite(near) ? near : 0;
}

/** The floor's height under a point: the surface, less how far the floor fell to get there. */
export function floorAt(roof: SteelRoofSite | undefined, deck: Plane, e: number, n: number) {
  const top = upOn(deck, { east: e, north: n });
  const fall = roof?.fall;
  return fall ? top - (fall.top - fallOf(fall, e, n)) * fall.per : top;
}
