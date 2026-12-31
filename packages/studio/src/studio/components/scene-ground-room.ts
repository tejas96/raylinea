'use client';
import type { StudioPicture } from '@raylinea/data/react';
import { useMemo } from 'react';
import type { ClearGround } from './camera-limits';
import { cameraRoomOf, sharpnessOf } from './scene-pictures';
import { sceneRoomOf } from './scene-room';

/**
 * The camera's ground for the picture it shows: its sharpness (how close it comes
 * and what the first view opens on), the ground it keeps to, and how big the scene is — the ground
 * plan's reach sizes it, so a ground design's far land is never cut off. The same objects while
 * the picture, its stretch and the scan's ground stay.
 */
export function useSceneGround(
  picture: StudioPicture,
  pictureScale: number,
  designScale: number,
  lidar: { readonly ground: ClearGround | null },
) {
  const scanGround = lidar.ground;
  const sharpness = useMemo(
    () => sharpnessOf(picture, pictureScale, designScale),
    [picture, pictureScale, designScale],
  );
  const clear = useMemo(
    () => cameraRoomOf(scanGround, picture, pictureScale, designScale),
    [scanGround, picture, pictureScale, designScale],
  );
  const reach = picture.kind === 'sky' ? (picture.ground?.plan.reach ?? null) : null;
  const room = useMemo(
    () => sceneRoomOf(reach === null ? null : (reach.east - reach.west) * designScale),
    [reach, designScale],
  );
  return { sharpness, clear, room };
}
