'use client';
import type { BoxDrawn, WiringDrawn } from '@raylinea/data/react';
import type { ThemePalette } from '@raylinea/theme';
import { useThree } from '@react-three/fiber';
import { memo, useEffect, useMemo } from 'react';
import { type BufferGeometry, type Material, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { sceneAt } from './scene-point';
import { caseShapeOf, roomShapeOf, standShapeOf, turnOf } from './wiring-cases';

/**
 * The inverters, the boards and the meter where they stand (`T-M05-006`): true to their size, on their
 * wall, on a stand, or as the hole a cable goes in by. An offer's are blue glass: nothing is there yet.
 */

const untouched = () => null;
const GLASS_OPACITY = 0.62;
/** In the top view a case lies on the map, seen from over it. */
const FLAT_M = 0.09;
const FLAT_THIN = 0.02;
const GLASS_ORDER = 9;

/** Its stand's cover and its small room are gone with it where its shape changes. */
function useShape(make: () => BufferGeometry | null, key: string): BufferGeometry | null {
  // biome-ignore lint/correctness/useExhaustiveDependencies: the key names all that the shape is made from
  const shape = useMemo(make, [key]);
  useEffect(() => () => shape?.dispose(), [shape]);
  return shape;
}

type Stands = Pick<BoxDrawn, 'pose' | 'size'>;

/** One case with what it stands on. */
const Case = memo(function Case({
  kind,
  stands: { pose, size },
  flat,
  material,
  glass,
  palette,
}: {
  kind: Parameters<typeof caseShapeOf>[0];
  stands: Stands;
  flat: boolean;
  material: Material;
  glass: boolean;
  palette: ThemePalette;
}) {
  const { middle, stands, inside, floorM } = pose;
  const inRoom = inside && stands;
  const hole = inside && !stands;
  const underM = middle.up - size.highM / 2 - floorM;
  const sized = `${size.wideM}:${size.highM}:${size.deepM}`;
  const own = useShape(
    () => (inRoom ? null : caseShapeOf(hole ? 'inside' : kind, size, palette)),
    `${kind}:${hole}:${inRoom}:${sized}`,
  );
  const under = useShape(
    () => {
      if (inRoom) return roomShapeOf(middle.up - floorM, palette);
      return stands ? standShapeOf(size, underM, palette) : null;
    },
    `${stands}:${inRoom}:${sized}:${underM.toFixed(2)}`,
  );
  const at = sceneAt(middle.east, middle.north, flat ? FLAT_M : middle.up);
  const shared = {
    material,
    raycast: untouched,
    castShadow: !glass && !flat,
    receiveShadow: !flat,
  };
  return (
    <group position={at} rotation-y={turnOf(pose)} scale-y={flat ? FLAT_THIN : 1}>
      {own === null ? null : (
        <mesh
          geometry={own}
          // The hole is on the outside of the wall it goes through.
          position-z={hole ? size.deepM / 2 : 0}
          renderOrder={glass ? GLASS_ORDER : 0}
          {...shared}
        />
      )}
      {under === null || flat ? null : (
        <mesh geometry={under} renderOrder={glass ? GLASS_ORDER : 0} {...shared} />
      )}
    </group>
  );
});

/**
 * A case on the wall away from the sun is still white plastic to the eye: a share of its own colour is
 * always seen, so its screen and its glands are told apart there.
 */
const OWN_LIGHT = 0.32;

function solidCase(): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.1 });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * ${OWN_LIGHT};`,
    );
  };
  return material;
}

function useCaseMaterials(palette: ThemePalette) {
  const materials = useMemo(
    () => ({
      solid: solidCase(),
      flat: new MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      goes: new MeshBasicMaterial({ color: palette['scene-look'], toneMapped: false }),
      glass: new MeshStandardMaterial({
        color: palette['scene-panel-offer'],
        emissive: palette['scene-panel-offer'],
        emissiveIntensity: 0.25,
        transparent: true,
        opacity: GLASS_OPACITY,
        roughness: 0.4,
      }),
    }),
    [palette],
  );
  useEffect(
    () => () => {
      for (const material of Object.values(materials)) material.dispose();
    },
    [materials],
  );
  return materials;
}

export const StudioWiringCases = memo(function StudioWiringCases({
  drawn: { boxes, things, homes, look },
  flat,
  palette,
}: {
  drawn: Pick<WiringDrawn, 'boxes' | 'things' | 'homes' | 'look'>;
  flat: boolean;
  palette: ThemePalette;
}) {
  const invalidate = useThree((state) => state.invalidate);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a case that moved asks for one frame
  useEffect(() => invalidate(), [boxes, things, homes, flat, invalidate]);
  const { solid, flat: plain, glass, goes } = useCaseMaterials(palette);
  const real = flat ? plain : solid;
  const offered = look === 'offer';
  // The meter is on the house already: an offer never draws it as something new.
  const isGlass = ({ what, fresh }: WiringDrawn['things'][number]) =>
    fresh || (offered && what !== 'meter');
  return (
    <group name="wiring-cases">
      {boxes.map((box) => (
        <Case
          key={box.id}
          kind="inverter"
          stands={box}
          material={offered ? glass : box.goes ? goes : real}
          glass={offered}
          {...{ flat, palette }}
        />
      ))}
      {things.map((thing) => (
        <Case
          key={thing.key}
          kind={thing.what}
          stands={thing}
          material={isGlass(thing) ? glass : real}
          glass={isGlass(thing)}
          {...{ flat, palette }}
        />
      ))}
      {homes.map((home) => (
        <Case
          key={`${home.pose.middle.east}:${home.pose.middle.north}:${home.pose.middle.up}`}
          kind="inverter"
          stands={home}
          material={glass}
          glass
          {...{ flat, palette }}
        />
      ))}
    </group>
  );
});
