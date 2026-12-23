import type { GroundPoint } from './ground';
import { fillFrame, groundAt } from './panel-fill-ground';
import type { GroundShape } from './panel-layout';
import { outlinesOf } from './panel-way-outline';
import { ROUND_M } from './panel-work-ground';

/**
 * The ground lit round a place a person asked about: one clean shape, square to the
 * house. The narrow strips it runs into — between two tables, along an edge — are left out of it, for no
 * panel goes there and they make the shape hard to read.
 */

const STEP_M = 0.2;
/** A strip narrower than this is left out: no panel is. */
const LEAST_M = 1;
const LEAST = Math.round(LEAST_M / STEP_M);
/** Where the place itself is narrower than that, this much round it is lit. */
const PATCH_M = 2;
/** The lit ground lies this near the place. */
const NEAR_M = 1.2;

const HALF = Math.round(ROUND_M / STEP_M);
const SIDE = 2 * HALF + 1;

/** The squares that some square of `LEAST` a side covers, every one of it lit. */
function wideOnly(lit: Uint8Array): Uint8Array {
  // How many lit squares lie before each corner, both ways: a block is whole where its count is.
  const before = new Int32Array((SIDE + 1) * (SIDE + 1));
  const at = (c: number, r: number) => r * (SIDE + 1) + c;
  for (let r = 0; r < SIDE; r++) {
    for (let c = 0; c < SIDE; c++) {
      before[at(c + 1, r + 1)] =
        (lit[r * SIDE + c] as number) +
        (before[at(c, r + 1)] as number) +
        (before[at(c + 1, r)] as number) -
        (before[at(c, r)] as number);
    }
  }
  const wide = new Uint8Array(lit.length);
  for (let r = 0; r + LEAST <= SIDE; r++) {
    for (let c = 0; c + LEAST <= SIDE; c++) {
      const [far, low] = [c + LEAST, r + LEAST];
      const count =
        (before[at(far, low)] as number) -
        (before[at(c, low)] as number) -
        (before[at(far, r)] as number) +
        (before[at(c, r)] as number);
      if (count < LEAST * LEAST) continue;
      for (let row = r; row < low; row++) wide.fill(1, row * SIDE + c, row * SIDE + far);
    }
  }
  return wide;
}

/** The lit squares joined to the one nearest the middle; `null` with none near it. */
function pieceAtMiddle(lit: Uint8Array): Uint8Array | null {
  let [start, far] = [-1, NEAR_M / STEP_M];
  lit.forEach((on, i) => {
    const away = Math.hypot((i % SIDE) - HALF, Math.floor(i / SIDE) - HALF);
    if (on === 1 && away < far) [start, far] = [i, away];
  });
  if (start < 0) return null;
  const piece = new Uint8Array(lit.length);
  piece[start] = 1;
  const open = [start];
  for (let i = open.pop(); i !== undefined; i = open.pop()) {
    const c = i % SIDE;
    const beside = [c > 0 ? i - 1 : -1, c < SIDE - 1 ? i + 1 : -1, i - SIDE, i + SIDE];
    for (const next of beside) {
      if (lit[next] !== 1 || piece[next] === 1) continue;
      piece[next] = 1;
      open.push(next);
    }
  }
  return piece;
}

/** The ground round a place where `isLit`, square to a house turned `turnDeg`. */
export function litRound(
  place: GroundPoint,
  turnDeg: number,
  isLit: (at: GroundPoint) => boolean,
): readonly GroundShape[] {
  const frame = fillFrame(turnDeg);
  const onGround = ({ east, north }: GroundPoint): GroundPoint => {
    const off = groundAt(frame, east, -north);
    return { east: place.east + off.east, north: place.north + off.north };
  };
  const squareOf = (i: number): GroundPoint => ({
    east: ((i % SIDE) - HALF) * STEP_M,
    north: (Math.floor(i / SIDE) - HALF) * STEP_M,
  });
  const lit = Uint8Array.from({ length: SIDE * SIDE }, (_, i) =>
    isLit(onGround(squareOf(i))) ? 1 : 0,
  );
  const patch = () =>
    lit.map((on, i) => {
      const { east, north } = squareOf(i);
      return Math.max(Math.abs(east), Math.abs(north)) <= PATCH_M ? on : 0;
    });
  const piece = pieceAtMiddle(wideOnly(lit)) ?? pieceAtMiddle(patch());
  if (piece === null) return [];
  const grid = {
    cols: SIDE,
    rows: SIDE,
    stepM: STEP_M,
    west: -HALF * STEP_M,
    south: -HALF * STEP_M,
  };
  return outlinesOf(grid, piece).map(({ outer, holes }) => ({
    outer: outer.map(onGround),
    holes: holes.map((hole) => hole.map(onGround)),
  }));
}
