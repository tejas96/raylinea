import { type CableSurfaces, outBy, raised } from './cable-surfaces';
import type { WirePlace } from './wiring';
import type { WiredPose } from './wiring-shapes';
import type { StandSize } from './wiring-stand-size';
import { STAND_M } from './wiring-things';
import { floorOfHung, wallFaceDeg } from './wiring-wall-spots';

/** Where a thing of a size stands; `null` where its wall or its roof is gone. */
export function wiredPoseOf(
  surfaces: CableSurfaces,
  place: WirePlace,
  { highM, deepM }: Pick<StandSize, 'highM' | 'deepM'>,
): WiredPose | null {
  if (place.on === 'wall' || place.on === 'inside') {
    const hung = floorOfHung(surfaces, place);
    if (hung === null) return null;
    const { wall, at, floorM } = hung;
    const inside = place.on === 'inside';
    const middle = raised(outBy(at, wall.out, (inside ? -deepM : deepM) / 2), floorM + place.upM);
    return { middle, faceDeg: wallFaceDeg(wall), floorM, stands: false, inside };
  }
  const floor = place.on === 'roof' ? surfaces.floors.find(({ id }) => id === place.roof) : null;
  if (floor === undefined) return null;
  const floorM = floor?.upAt(place.at) ?? 0;
  return {
    middle: raised(place.at, floorM + STAND_M + highM / 2),
    ...{ faceDeg: place.faceDeg, floorM, stands: true },
    inside: place.on === 'ground' && place.room === true,
  };
}
