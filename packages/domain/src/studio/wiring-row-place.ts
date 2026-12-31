import { type CableSurfaces, times } from './cable-surfaces';
import type { Touched } from './roof-scene';
import type { WirePlace } from './wiring';
import { placeUnder } from './wiring-box-place';
import { plus } from './wiring-places';
import { type RowSize, SMALL_CASE } from './wiring-stand-size';
import { roomsOf } from './wiring-stands';
import { wallOfPlace } from './wiring-wall-spots';

const RADIANS = Math.PI / 180;

/**
 * Where all inverters come to stand under one finger: side by side in one row, the
 * first to the left as a person who stands before them sees it, with the room of each board and DCDB between them.
 * On a wall the row slides so that it ends on it.
 */
export function rowUnder(
  surfaces: CableSurfaces,
  touched: Touched,
  sizes: readonly RowSize[],
  was: WirePlace,
): readonly WirePlace[] {
  const [first = SMALL_CASE] = sizes;
  const held = placeUnder(surfaces, touched, first, was);
  const face = held.faceDeg * RADIANS;
  // To the right of a person who looks at its front.
  const right = { east: -Math.cos(face), north: Math.sin(face) };
  const offs: number[] = [];
  let edgeM = 0;
  for (const { boardM, rightM, wideM } of roomsOf(sizes)) {
    // The room of a board is on the left of its box, that of a DCDB on its right.
    offs.push(edgeM + (boardM + wideM - rightM) / 2);
    edgeM += wideM;
  }
  const startM = offs[0] ?? 0;
  const lastM = (offs.at(-1) ?? 0) - startM;
  let shiftM = 0;
  const on = held.on === 'wall' ? wallOfPlace(surfaces, held) : null;
  if (on !== null) {
    const toRight = on.wall.along.east * right.east + on.wall.along.north * right.north > 0;
    const roomM = toRight ? on.wall.lengthM - on.alongM : on.alongM;
    const last = sizes.at(-1);
    const pastM = last === undefined ? 0 : last.wideM / 2 + last.rightM;
    shiftM = Math.min(0, roomM - lastM - pastM);
  }
  return sizes.map((size, i) => {
    const at = plus(held.at, times(right, (offs[i] ?? 0) - startM + shiftM));
    return placeUnder(surfaces, { ...touched, at }, size, held);
  });
}
