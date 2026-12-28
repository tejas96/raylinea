'use client';
import type { ThemePalette } from '@raylinea/theme';
import { useEffect, useMemo } from 'react';
import { DoubleSide, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { panelFaceOf } from './panel-meshes';
import { sunColourOf } from './panel-sun-look';
import type { PanelLit } from './panel-sun-mesh';

/** A panel's frame shows round its colour. */
const FACE_SHARE = 0.95;
const FACE_ORDER = 7;

const untouched = () => null;

/** Each panel's face in the colour of its sun: one draw for them all. */
export function PanelSunFaces({
  lit,
  matrices,
  palette,
}: {
  lit: readonly PanelLit[];
  matrices: readonly Matrix4[];
  palette: ThemePalette;
}) {
  const mesh = useMemo(() => {
    const colourOf = sunColourOf(palette);
    const made = new InstancedMesh(
      panelFaceOf(),
      new MeshBasicMaterial({ transparent: true, toneMapped: false, side: DoubleSide }),
      Math.max(1, matrices.length),
    );
    const smaller = new Matrix4().makeScale(FACE_SHARE, 1, FACE_SHARE);
    matrices.forEach((matrix, i) => {
      made.setMatrixAt(i, matrix.clone().multiply(smaller));
      made.setColorAt(i, colourOf(lit[i]?.tone ?? 1));
    });
    made.count = matrices.length;
    made.renderOrder = FACE_ORDER;
    made.raycast = untouched;
    made.frustumCulled = false;
    return made;
  }, [lit, matrices, palette]);
  useEffect(
    () => () => {
      mesh.geometry.dispose();
      (mesh.material as MeshBasicMaterial).dispose();
      mesh.dispose();
    },
    [mesh],
  );
  return <primitive object={mesh} />;
}
