'use client';
import type { ObjectShown, SafetyDrawn } from '@raylinea/data/react';
import type { ShadowBox } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { useMemo, useRef } from 'react';
import { PictureShadeMaterial } from '../../../lib/scene/PictureShadeMaterial';
import { pointOf } from './house-shots';
import { mastsOf, thingsInViews } from './house-views';
import { StudioObjects } from './StudioObjects';

/** Just over the ground, as the shade on the site's picture lies. */
const LIFT_M = 0.04;
/** How dark the shade lies on the white ground: a paper is printed. */
const SHADE = 0.45;
/** A mast is dark and a little over its true width: metal in the sun is white on a white paper. */
const MAST_M = 0.07;
const NO_MARKS = { lengths: [], openLength: null, guides: [], guidesUpM: 0 };

/** What the drawings' pictures have in place of the scene's own: the things of the plant alone, and a ground that only takes a shade. */
export function StudioHouseViewSet({
  things,
  rods,
  room,
  palette,
}: {
  things: readonly ObjectShown[];
  rods: SafetyDrawn['rods'];
  room: ShadowBox;
  palette: ThemePalette;
}) {
  const kept = useMemo(() => thingsInViews(things), [things]);
  const masts = useMemo(() => [...rods, ...mastsOf(kept)], [rods, kept]);
  const layer = useRef<HTMLDivElement>(null);
  const side = 2 * room.halfM;
  return (
    <>
      <mesh
        position={[room.east, LIFT_M, -room.north]}
        rotation-x={-Math.PI / 2}
        receiveShadow
        frustumCulled={false}
      >
        <planeGeometry args={[side, side]} />
        <PictureShadeMaterial color={palette['scene-shade']} opacity={SHADE} />
      </mesh>
      <StudioObjects
        {...{ things: kept, palette, layer, ...NO_MARKS }}
        moving={false}
        skyShare={1}
      />
      {masts.map(({ id, at, heightM }) => (
        <mesh key={id} position={pointOf(at, at.up + heightM / 2)}>
          <cylinderGeometry args={[MAST_M / 2, MAST_M / 2, heightM]} />
          <meshBasicMaterial color={palette['scene-shade']} />
        </mesh>
      ))}
    </>
  );
}
