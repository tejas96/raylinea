'use client';
import { sceneLongestWayOf, sceneShadowBoxOf } from '@raylinea/data/react';
import type { GroundBox, GroundSeen, RoofScene } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { useMemo } from 'react';
import { type Camera, type Color, Vector3 } from 'three';
import { groundShownPerMetre } from './camera-limits';

/**
 * What a sun over these roofs is drawn with, wherever it stands: the scene's own, and that of a proposal's pictures. Its
 * shadows fall over the scan's ground while the scan shows, in LiDAR, with the time strip open or not; else round the
 * roofs as the picture scales them.
 */
export function useSunLamp(
  roofs: RoofScene,
  scale: number,
  scanGround: GroundBox | null,
  {
    look,
    sky,
    palette,
  }: {
    readonly look: { readonly shadowMapPx: number };
    readonly sky: { readonly skyLight: Color };
    readonly palette: ThemePalette;
  },
) {
  const room = useMemo(
    () => sceneShadowBoxOf(roofs, scale, scanGround),
    [roofs, scale, scanGround],
  );
  const way = useMemo(() => sceneLongestWayOf(roofs), [roofs]);
  return { shadowMapPx: look.shadowMapPx, room, way, palette, skyColour: sky.skyLight };
}

const looking = new Vector3();
/**
 * The ground the camera looks at: where its middle line meets the ground, and how far round that the view shows, by the
 * camera's own rule for the ground a tilted view shows (`groundShownPerMetre`). `null` for a view that looks along the
 * ground or up.
 */
export function groundSeenOf(
  camera: Camera,
  size: { readonly width: number; readonly height: number },
): GroundSeen | null {
  camera.getWorldDirection(looking);
  if (looking.y >= 0 || camera.position.y <= 0) return null;
  const far = -camera.position.y / looking.y;
  return {
    east: camera.position.x + looking.x * far,
    north: -(camera.position.z + looking.z * far),
    radiusM: far * groundShownPerMetre(size, Math.acos(Math.min(1, -looking.y))),
  };
}
