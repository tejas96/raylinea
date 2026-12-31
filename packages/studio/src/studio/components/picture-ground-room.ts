import type { SkyPicturePiece } from '@raylinea/contracts';
import type { StudioPicture } from '@raylinea/data/react';
import type { GroundBox } from '@raylinea/domain';
import type { ClearGround } from './StudioCameraRig';

/**
 * Where the sky picture lies whole: the ground the camera keeps to, and whether the
 * roofs lie on the sharp centre's solid part.
 */

/**
 * The share of each side over which a picture fades into what lies under it: about 7 m of the 91 m
 * sharp centre, into the surround, and about 29 m of the 366 m surround, into the ground, so a 3D
 * view far out finds no edge.
 */
const FADE_EDGE = 0.08;
/** The share of each side over which a picture fades into what lies under it. */
export function fadeShare(): number {
  return FADE_EDGE;
}
/** Tiles laid edge to edge cover their box to within rounding: below this share, one is missing. */
const WHOLE_SHARE = 0.999;

/**
 * Whether the pieces cover their whole bounding box: a tile the provider left out leaves a hole that
 * the camera's limits must not count as picture. The pieces are tiles, which never overlap.
 */
function whole(pieces: readonly SkyPicturePiece[]): boolean {
  if (pieces.length === 0) return false;
  const west = Math.min(...pieces.map((piece) => piece.west));
  const east = Math.max(...pieces.map((piece) => piece.east));
  const south = Math.min(...pieces.map((piece) => piece.south));
  const north = Math.max(...pieces.map((piece) => piece.north));
  const covered = pieces.reduce(
    (sum, piece) => sum + (piece.east - piece.west) * (piece.north - piece.south),
    0,
  );
  return covered >= (east - west) * (north - south) * WHOLE_SHARE;
}

/**
 * The ground the picture shows whole, in metres from the pin: the softer picture round the sharp
 * one where there is one, else the sharp one — less its faded edges. The surround counts as soon as
 * it is sent: the first view is set as the sharp picture lands, and must stand as far back as the
 * street. Should the surround never decode, the plain ground still lies under the sharp picture.
 */
export function clearGroundOf(picture: StudioPicture): ClearGround | null {
  if (picture.kind !== 'sky') return null;
  const { laid } = picture;
  const outer = whole(laid.around) ? laid.around : laid.pieces;
  return clearOf(outer);
}

/** A layer's ground less its faded edges. */
export function clearOf(pieces: readonly GroundBox[]): ClearGround {
  const west = Math.min(...pieces.map((piece) => piece.west));
  const east = Math.max(...pieces.map((piece) => piece.east));
  const south = Math.min(...pieces.map((piece) => piece.south));
  const north = Math.max(...pieces.map((piece) => piece.north));
  const across = (east - west) * FADE_EDGE;
  const along = (north - south) * FADE_EDGE;
  return { west: west + across, east: east - across, south: south + along, north: north - along };
}

/**
 * Whether every roof lies on the sharp picture's solid part — inside its faded edges, which see
 * through to the surround — so the roof tops can wear it; else they wear the surround.
 */
export function roofsOnSharp(sharp: GroundBox, roofs: GroundBox): boolean {
  const clear = clearOf([sharp]);
  return (
    roofs.west >= clear.west &&
    roofs.east <= clear.east &&
    roofs.south >= clear.south &&
    roofs.north <= clear.north
  );
}
