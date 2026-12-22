import { type CableSurfaces, times } from './cable-surfaces';
import type { Touched } from './roof-touched';
import type { WirePlace } from './wiring';
import { BOXES_ON_BOARD } from './wiring-boards';
import { placeUnder } from './wiring-box-place';
import { plus } from './wiring-places';
import { BOARD_ROOM_M, SMALL_CASE, type StandSize } from './wiring-stand-size';
import { wallOfPlace } from './wiring-wall-spots';

const RADIANS = Math.PI / 180;

/**
 * Where all inverters come to stand under one finger (`T-M05-006`, `E59`): side by side in one row, the
 * first to the left as a person who stands before them sees it, with the room of each board between them.
 * On a wall the row slides so that it ends on it.
 */
export function rowUnder(
  surfaces: CableSurfaces,
  touched: Touched,
  sizes: readonly StandSize[],
  was: WirePlace,
): readonly WirePlace[] {
  const [first = SMALL_CASE] = sizes;
  const held = placeUnder(surfaces, touched, first, was);
  const face = held.faceDeg * RADIANS;
  // To the right of a person who looks at its front.
  const right = { east: -Math.cos(face), north: Math.sin(face) };
  const offs: number[] = [];
  let edgeM = 0;
  for (const [i, { wideM, sideM }] of sizes.entries()) {
    offs.push(edgeM + wideM / 2);
    edgeM += wideM + sideM + ((i + 1) % BOXES_ON_BOARD === 0 ? BOARD_ROOM_M : 0);
  }
  const startM = offs[0] ?? 0;
  const lastM = (offs.at(-1) ?? 0) - startM;
  let shiftM = 0;
  const on = held.on === 'wall' ? wallOfPlace(surfaces, held) : null;
  if (on !== null) {
    const toRight = on.wall.along.east * right.east + on.wall.along.north * right.north > 0;
    const roomM = toRight ? on.wall.lengthM - on.alongM : on.alongM;
    const half = (sizes.at(-1)?.wideM ?? 0) / 2;
    shiftM = Math.min(0, roomM - lastM - half);
  }
  return sizes.map((size, i) => {
    const at = plus(held.at, times(right, (offs[i] ?? 0) - startM + shiftM));
    return placeUnder(surfaces, { ...touched, at }, size, held);
  });
}
