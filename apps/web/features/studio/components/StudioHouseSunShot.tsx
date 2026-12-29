'use client';
import type { PanelRowShown } from '@raylinea/data/react';
import type { SunShot } from '@raylinea/data/react/studio';
import { SCAN_CELL_NUMBERS, type ScanCasters } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { useEffect, useMemo } from 'react';
import { BoxGeometry, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { castDepthOf } from '../../../lib/scene/sun-shadow-filter';
import { PanelSunFaces } from './PanelSunFaces';
import { facesOf, litIn } from './panel-sun-mesh';

/** A cell of the scan is solid from its top down to here, under the lowest of them and under the ground. */
const UNDER_M = 1;

/** A block for each cell of the scan that throws a shade; nothing of it is drawn. */
export function castersOf({ cells }: ScanCasters): InstancedMesh {
  const count = cells.length / SCAN_CELL_NUMBERS;
  const at = (i: number) =>
    cells.subarray(i * SCAN_CELL_NUMBERS, (i + 1) * SCAN_CELL_NUMBERS) as unknown as [
      east: number,
      north: number,
      topM: number,
      stepM: number,
    ];
  let foot = 0;
  for (let i = 0; i < count; i++) foot = Math.min(foot, at(i)[2]);
  foot -= UNDER_M;
  const made = new InstancedMesh(
    new BoxGeometry(1, 1, 1),
    new MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
    count,
  );
  const matrix = new Matrix4();
  for (let i = 0; i < count; i++) {
    const [east, north, topM, stepM] = at(i);
    matrix.makeScale(stepM, topM - foot, stepM).setPosition(east, (topM + foot) / 2, -north);
    made.setMatrixAt(i, matrix);
  }
  made.castShadow = true;
  made.customDepthMaterial = castDepthOf();
  made.frustumCulled = false;
  return made;
}

/** What the scan sees round the house: nothing of it is drawn, only the shadow it throws. */
function ScanShade({ scan }: { scan: ScanCasters }) {
  const mesh = useMemo(() => castersOf(scan), [scan]);
  useEffect(
    () => () => {
      mesh.geometry.dispose();
      (mesh.material as MeshBasicMaterial).dispose();
      mesh.customDepthMaterial?.dispose();
      mesh.dispose();
    },
    [mesh],
  );
  return <primitive object={mesh} />;
}

/** The panels in the colours of their sun, and the shade of what the scan sees, for one picture of the house. */
export function StudioHouseSunShot({
  shot,
  rows,
  palette,
}: {
  shot: SunShot;
  rows: readonly PanelRowShown[];
  palette: ThemePalette;
}) {
  const lit = useMemo(() => litIn(rows, shot), [rows, shot]);
  const matrices = useMemo(() => facesOf(rows, shot, false), [rows, shot]);
  return (
    <>
      {matrices.length === 0 ? null : <PanelSunFaces {...{ lit, matrices, palette }} />}
      {shot.scan === null ? null : <ScanShade scan={shot.scan} />}
    </>
  );
}
