import type { GroundPoint } from './ground';

/**
 * How far a picture shows a thing off its true place for each metre it stands up:
 * a sky picture is taken from a little off overhead, so a roof's top shows past its
 * walls by its height times this, while the ground shows where it is — the map's line-up already
 * puts the scan on the picture's ground. Each roof's move to its straight-down place is that lean
 * at its top; the lean is the one that fits them all (least squares through the ground). A roof
 * not above the ground says nothing of it; with none, nothing leans.
 */
export function pictureLeanOf(
  moves: readonly { readonly shift: GroundPoint; readonly topM: number }[],
): GroundPoint {
  let heightSquares = 0;
  let east = 0;
  let north = 0;
  for (const { shift, topM } of moves) {
    if (!(topM > 0)) continue;
    heightSquares += topM * topM;
    east += shift.east * topM;
    north += shift.north * topM;
  }
  return heightSquares === 0
    ? { east: 0, north: 0 }
    : { east: east / heightSquares, north: north / heightSquares };
}

/** Where a thing placed on the picture truly stands: moved back by the lean at its top. */
export function leanedBack(lean: GroundPoint, topM: number): GroundPoint {
  return { east: lean.east * topM, north: lean.north * topM };
}
