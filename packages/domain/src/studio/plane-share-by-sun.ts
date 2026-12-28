import type { PlaneShare } from './panel-energy';
import type { Way } from './panel-rows';
import { towardOf } from './panel-sun';
import type { SunSample } from './site-sunlight';
import { dotOf } from './view-pin';

const RADIANS = Math.PI / 180;

/**
 * What a plane makes of the best one where the energy source has not answered for the place: the sun's
 * own path and the sky's light, `estimated` and never kept.
 */
export function planeShareBySun(
  samples: readonly SunSample[],
  skyShare: number,
  latitude: number,
): PlaneShare {
  const suns = samples.map(towardOf);
  const level = suns.reduce((sum, toward) => sum + toward.up, 0) || 1;
  const read = (tiltDeg: number, facingDeg: number) => {
    const tilt = tiltDeg * RADIANS;
    const facing = facingDeg * RADIANS;
    const normal: Way = {
      east: Math.sin(tilt) * Math.sin(facing),
      north: Math.sin(tilt) * Math.cos(facing),
      up: Math.cos(tilt),
    };
    const direct =
      suns.reduce((sum, toward) => sum + Math.max(0, dotOf(toward, normal)), 0) / level;
    return (1 - skyShare) * direct + (skyShare * (1 + Math.cos(tilt))) / 2;
  };
  const toEquator = latitude >= 0 ? 180 : 0;
  const best = Math.max(...Array.from({ length: 12 }, (_, i) => read(i * 5, toEquator)));
  return (tiltDeg, facingDeg) => Math.min(1, read(tiltDeg, facingDeg) / best);
}
