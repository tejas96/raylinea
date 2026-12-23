import { type GroundBox, type GroundPoint, ringBox, savedPoint } from './ground';
import { type Quad, ringsMeet } from './panel-quads';
import { onSurface, type RowGround, type RowLay, rowCorners } from './panel-rows';

/**
 * Rows put where a design keeps them. A place is saved to the centimetre, so each of two
 * rows a panel's gap apart may come up to 7 mm nearer the other: one that comes too near takes the next
 * centimetre instead.
 */

/** A row with the place it is to have, and the surface it lies on. */
export interface Settling {
  readonly row: { readonly on: string; readonly at: GroundPoint };
  readonly lay: RowLay;
  readonly ground: RowGround;
}

const CM_M = 0.01;
/** A row the studio puts down stands no nearer to another than its panels' gap less this. */
export const SETTLED_NEARER_M = 0.005;
/** A row's place moves by no more than this as it settles. */
const SETTLES_M = 2 * CM_M;
/** A row gives way to the others this many times at most. */
const ROUNDS = 4;

/** The places a design may keep something at within 2 cm of where it is to stand, the nearest first. */
export function savedRound(at: GroundPoint): readonly GroundPoint[] {
  const far = (place: GroundPoint) => Math.hypot(place.east - at.east, place.north - at.north);
  const { east, north } = savedPoint(at);
  return [-2, -1, 0, 1, 2]
    .flatMap((e) =>
      [-2, -1, 0, 1, 2].map((n) => ({ east: east + e * CM_M, north: north + n * CM_M })),
    )
    .map(savedPoint)
    .filter((place) => far(place) <= SETTLES_M + 1e-9)
    .sort((a, b) => far(a) - far(b));
}

const sameSurface = (a: Settling, b: Settling): boolean =>
  a.row.on === b.row.on &&
  a.ground.slopeDeg === b.ground.slopeDeg &&
  a.ground.downDeg === b.ground.downDeg;

const ringOf = ({ row, lay, ground }: Settling): Quad => onSurface(ground, rowCorners(row, lay));

/** The rows of its surface whose boxes meet one's own: those that may come too near it. */
function nearTo(all: readonly Settling[], boxes: readonly GroundBox[], i: number): number[] {
  const [row, own] = [all[i] as Settling, boxes[i] as GroundBox];
  const near: number[] = [];
  boxes.forEach((box, j) => {
    if (box.west > own.east || box.east < own.west) return;
    if (box.south > own.north || box.north < own.south) return;
    if (j !== i && sameSurface(row, all[j] as Settling)) near.push(j);
  });
  return near;
}

/**
 * The rows each on a centimetre where it keeps clear of every other, and of those that `stay`. Where one
 * has no such place it goes clear of those that stay and those asked before it, and the rest go on in
 * turn: once from the first row to the last, then from the last to the first.
 */
export function rowsSettled<Row extends Settling>(
  rows: readonly Row[],
  stay: readonly Settling[],
): Row[] {
  const movedTo = (row: Row, at: GroundPoint): Row => ({ ...row, row: { ...row.row, at } });
  const now = rows.map((row) => movedTo(row, savedPoint(row.row.at)));
  const all = [...now, ...stay];
  const rings = all.map(ringOf);
  const boxes = rings.map((ring, i) => ringBox(ring, SETTLES_M + (all[i] as Settling).lay.gapM));
  const near = rows.map((_, i) => nearTo(all, boxes, i));
  const isClear = (i: number, ring: Quad, of: readonly number[]) => {
    const apartM = (rows[i] as Row).lay.gapM - SETTLED_NEARER_M;
    return of.every((j) => !ringsMeet(ring, rings[j] as Quad, -apartM));
  };
  const isTight = (i: number) => !isClear(i, rings[i] as Quad, near[i] as readonly number[]);
  const inTurn = rows.map((_, i) => i);
  for (let round = 0; round < ROUNDS && inTurn.some(isTight); round++) {
    const asked = new Set(stay.map((_, i) => rows.length + i));
    for (const i of round % 2 === 0 ? inTurn : [...inTurn].reverse()) {
      if (isTight(i)) {
        const row = rows[i] as Row;
        const others = near[i] as readonly number[];
        const places = savedRound(row.row.at).map((at) => movedTo(row, at));
        const next =
          places.find((each) => isClear(i, ringOf(each), others)) ??
          places.find((each) =>
            isClear(
              i,
              ringOf(each),
              others.filter((j) => asked.has(j)),
            ),
          );
        if (next !== undefined) {
          now[i] = next;
          rings[i] = ringOf(next);
        }
      }
      asked.add(i);
    }
  }
  return now;
}
