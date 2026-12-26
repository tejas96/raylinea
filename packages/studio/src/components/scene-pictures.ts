import { groundRoomOf, type StudioPicture } from '@raylinea/data/react';
import type { Sharpness } from './camera-limits';
import type { SceneFit } from './camera-poses';
import type { RoofTopPicture } from './photo-reader';
import { clearGroundOf, clearOf, roofsOnSharp } from './picture-ground-room';
import type { ClearGround } from './StudioCameraRig';

/**
 * The scene's pictures: the sky picture stretched about the pin by the first true
 * length, the straight-down picture moved by the line-up, the one picture the roof tops wear, the
 * camera's room on it, and its sharpness.
 */

/** The straight-down picture's move by the line-up, east and north. */
export type GroundShift = { readonly east: number; readonly north: number };

/** A box of ground stretched about the pin, as the picture is by the first true length. */
export function scaledBox<B extends ClearGround>(box: B | null, scale: number): B | null {
  if (box === null || scale === 1) return box;
  return {
    ...box,
    west: box.west * scale,
    east: box.east * scale,
    south: box.south * scale,
    north: box.north * scale,
  };
}

/** The picture a roof's top wears, laid where the stretched — or moved — picture lies. */
function scaledTop(top: RoofTopPicture, scale: number, shift: GroundShift | null): RoofTopPicture {
  const box = scaledBox(top, scale) ?? top;
  if (shift === null) return box;
  return {
    ...box,
    west: box.west + shift.east,
    east: box.east + shift.east,
    south: box.south + shift.north,
    north: box.north + shift.north,
  };
}

/**
 * The picture the roofs' tops wear: the sky picture stretched — its sharp centre while every roof
 * lies on it, else the surround, as one model wears one picture — or your own where it lies.
 */
export function roofTopIn(
  kind: StudioPicture['kind'],
  sky: { readonly sharp: RoofTopPicture | null; readonly around: RoofTopPicture | null },
  own: RoofTopPicture | null,
  scale: number,
  onSharp: boolean,
  shift: GroundShift | null,
): RoofTopPicture | null {
  if (kind === 'own') return own;
  if (kind !== 'sky' || sky.sharp === null) return null;
  if (onSharp || sky.around === null) return scaledTop(sky.sharp, scale, shift);
  return scaledTop(sky.around, scale, shift);
}

/** Whether the roofs lie on the stretched — or moved — sharp centre's solid part; with none, they do. */
export const roofsOnSharpIn = (
  sharp: RoofTopPicture | null,
  scale: number,
  roofs: SceneFit | null,
  shift: GroundShift | null,
) => sharp === null || roofs === null || roofsOnSharp(scaledTop(sharp, scale, shift), roofs);

/** A picture is chosen and its texture not drawn yet: the roofs that will wear it wait, plain. */
export const pictureComing = (
  kind: StudioPicture['kind'],
  sharp: RoofTopPicture | null,
  own: RoofTopPicture | null,
) => (kind === 'sky' && sharp === null) || (kind === 'own' && own === null);

/**
 * What the roofs wait for, plain, before they wear a picture: the picture, and — for roofs off the
 * sharp centre — the surround while it is built, so they are built once, never first in the sharp
 * picture's see-through edge. A surround that never decodes leaves them plain, never see-through.
 */
export const roofsPictureComing = (
  picture: StudioPicture,
  sky: { readonly sharp: RoofTopPicture | null; readonly around: RoofTopPicture | null },
  own: RoofTopPicture | null,
  onSharp: boolean,
) =>
  pictureComing(picture.kind, sky.sharp, own) ||
  (picture.kind === 'sky' && picture.laid.around.length > 0 && sky.around === null && !onSharp);

/**
 * The camera's room: the scan's ground while the scan shows in place of the picture, in LiDAR;
 * on the ground plan, the site's reach — a square 730 m across for a roof design and 3 km for
 * ground (the owner's rulings), the wider picture and the tiles showing past the wide one — inside
 * the wider picture; else the sky picture's sharp ground. The plan lies at the sky picture's place,
 * stretched by the design's own scale (`designScale`) whichever picture shows.
 */
export function cameraRoomOf(
  scanGround: ClearGround | null,
  picture: Parameters<typeof clearGroundOf>[0],
  pictureScale: number,
  designScale: number,
): ClearGround | null {
  if (scanGround !== null) return scanGround;
  if (picture.kind === 'sky' && picture.ground !== null) {
    return scaledBox(groundRoomOf(picture.ground), designScale);
  }
  return scaledBox(clearGroundOf(picture), pictureScale);
}

/**
 * The camera's sharpness: the sharpest sky picture's, which sets how close it comes — the same on
 * the straight-down picture as on the sky picture (owner) — and the one the first view opens on:
 * the surround's where there is one, so a new design opens on the whole site round the pin, a big
 * one included, as Reslink's first view does; a house is one zoom in away (owner).
 */
export function sharpnessOf(picture: StudioPicture, scale: number, designScale: number): Sharpness {
  if (picture.kind !== 'sky') {
    return { metresPerPixel: null, openingMetresPerPixel: null, openingClear: null };
  }
  // On the ground plan the first view stays on the wide picture: one picture, no tile.
  const { ground } = picture;
  return {
    metresPerPixel: (picture.closestMetresPerPixel ?? picture.metresPerPixel) * scale,
    openingMetresPerPixel: (picture.aroundMetresPerPixel ?? picture.metresPerPixel) * scale,
    openingClear: ground === null ? null : scaledBox(clearOf([ground.wide]), designScale),
  };
}

/** The straight-down picture lies in true metres: the first length's stretch is the sky picture's. */
export const groundScaleOf = (shift: GroundShift | null, designScale: number): number =>
  shift === null ? designScale : 1;
