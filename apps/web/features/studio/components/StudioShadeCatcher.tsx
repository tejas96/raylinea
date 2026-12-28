'use client';
import { memo, useMemo } from 'react';
import { fadedAtEdge, fadeKeyOf } from '../../../lib/scene/edge-fade';
import { PictureShadeMaterial, SHADE_DRAWN } from '../../../lib/scene/PictureShadeMaterial';
import type { ClearGround } from './camera-limits';

/** The catcher's reach each way from the pin, and its lift over the picture. */
const CATCHER_REACH_M = 120;
const CATCHER_LIFT_M = 0.04;

/**
 * The model's shadows on the picture while the sun is shown in the 3D view: only what the person
 * sees casts — the drawn roofs and the things they added — so no shadow falls from a building the
 * screen does not show. The height map's neighbours and trees cast in LiDAR, where they stand; the
 * shade numbers count them in every view.
 */
export const StudioShadeCatcher = memo(function StudioShadeCatcher({
  clear,
}: {
  /** The picture's sharp ground: shade is drawn on the picture alone. `null` with no picture. */
  clear: ClearGround | null;
}) {
  const edge = clear === null ? 'none' : fadeKeyOf(clear);
  // Past the picture's sharp ground, so no shade lies on the empty stage round it.
  const patch = useMemo(
    () => (clear === null ? undefined : fadedAtEdge(clear, SHADE_DRAWN)),
    [clear],
  );
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={CATCHER_LIFT_M} receiveShadow frustumCulled={false}>
      <planeGeometry args={[CATCHER_REACH_M * 2, CATCHER_REACH_M * 2]} />
      <PictureShadeMaterial
        key={edge}
        {...(patch === undefined
          ? {}
          : { onBeforeCompile: patch, customProgramCacheKey: () => `shade-catcher:${edge}` })}
      />
    </mesh>
  );
});
