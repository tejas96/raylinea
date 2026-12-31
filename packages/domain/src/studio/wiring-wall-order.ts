import type { GroundPoint } from './ground';
import { between, nearestOnSegment } from './roof-shape';
import type { CableWall } from './wiring-shapes';
import type { RowSize } from './wiring-stand-size';
import { middleOf } from './wiring-stands';
import { bestWallSpot, rightAlong, type SpotsAsk } from './wiring-wall-spots';

/**
 * The order in which many boxes are numbered: along the walls near their strings, so those of one board
 * stand beside each other and the numbers go round the building.
 */
export function orderAlongWalls(
  ask: SpotsAsk,
  sizes: readonly RowSize[],
  panelsOf: readonly (readonly GroundPoint[])[],
): readonly number[] {
  const { walls } = ask.surfaces;
  const { meter } = ask;
  // Round the building from the wall the meter hangs on, and on each wall from the left.
  const farOf = ({ from, to }: CableWall) => (meter === null ? 0 : farFromSide(meter, from, to));
  const first = walls.reduce(
    (best, wall, i) => (farOf(wall) < farOf(walls[best] ?? wall) ? i : best),
    0,
  );
  const at = sizes.map((size, i) => {
    const panels = panelsOf[i] ?? [];
    const looked = { ...ask, panelsEach: panels.length };
    const spot = bestWallSpot(looked, middleOf(panels), size.wideM + size.sideM + size.rightM, []);
    if (spot === null) return { i, wall: walls.length, alongM: 0 };
    const wall = (walls.indexOf(spot.wall) - first + walls.length) % walls.length;
    return { i, wall, alongM: rightAlong(spot.wall) * spot.alongM };
  });
  return at.sort((a, b) => a.wall - b.wall || a.alongM - b.alongM || a.i - b.i).map(({ i }) => i);
}

const farFromSide = (at: GroundPoint, from: GroundPoint, to: GroundPoint): number =>
  between(at, nearestOnSegment(at, from, to));
