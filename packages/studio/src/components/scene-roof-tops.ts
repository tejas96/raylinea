'use client';
import type { StudioPicture } from '@raylinea/data/react';
import type { StudioView } from '@raylinea/domain';
import { useMemo, useState } from 'react';
import type { SceneFit } from './camera-poses';
import type { RoofTopPicture } from './photo-reader';
import {
  type GroundShift,
  pictureComing,
  roofsOnSharpIn,
  roofsPictureComing,
  roofTopIn,
} from './scene-pictures';

/**
 * The picture the roof tops wear, and whether the stage waits for one: the ground's
 * sharp picture, or the surround for roofs off it — or, in 3D on the ground plan, its sharp roof
 * patch once built (the wide picture until then, one change in all), so roof colours never change
 * as the view zooms. The stage waits for the picture alone, never for tiles.
 */
export function useRoofTops(
  picture: StudioPicture,
  view: StudioView,
  fit: SceneFit | null,
  pictureScale: number,
  shift: GroundShift | null,
) {
  const [sharp, setSharp] = useState<RoofTopPicture | null>(null);
  const [around, setAround] = useState<RoofTopPicture | null>(null);
  const [ownTop, setOwnTop] = useState<RoofTopPicture | null>(null);
  const [patch, setPatch] = useState<RoofTopPicture | null>(null);
  const patched = view !== 'top' && patch !== null;
  const tops = useMemo(
    () => (patched ? { sharp: patch, around: sharp } : { sharp, around }),
    [patched, patch, sharp, around],
  );
  // One picture for the roofs while nothing about it changes: a new one rebuilds every roof.
  // A yes or no, so a roof moved on the sharp centre keeps the same picture and rebuilds nothing.
  const onSharp = roofsOnSharpIn(tops.sharp, pictureScale, fit, shift);
  const roofTop = useMemo(
    () => roofTopIn(picture.kind, tops, ownTop, pictureScale, onSharp, shift),
    [picture.kind, tops, ownTop, pictureScale, onSharp, shift],
  );
  const told = useMemo(
    () => ({ onSharp: setSharp, onAround: setAround, onOwnTop: setOwnTop, onPatch: setPatch }),
    [],
  );
  return {
    told,
    roofTop,
    roofsComing: roofsPictureComing(picture, tops, ownTop, onSharp),
    stageWaits: pictureComing(picture.kind, sharp, ownTop) || picture.kind === 'waiting',
  };
}
