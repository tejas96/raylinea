'use client';
import type { PanelRowShown, PanelsSunDrawn, RoofSunDrawn } from '@raylinea/data/react';
import type { ModelPoint } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { Html, Line } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { memo, type RefObject, useEffect, useMemo } from 'react';
import { DoubleSide, InstancedMesh, Matrix4, MeshBasicMaterial } from 'three';
import { panelFaceOf } from './panel-meshes';
import { sunColourOf } from './panel-sun-look';
import {
  facesOf,
  groundOf,
  litIn,
  materialGone,
  numbersMaterial,
  numbersOf,
  type PanelLit,
  roofSunMaterial,
  sidesOf,
} from './panel-sun-mesh';

/**
 * The sun on the panels: each panel in the colour of the sun it keeps, with
 * its number where it is wide enough on the screen to hold one, and those under the limit ringed; or the
 * whole roof in the same colours, the panels on it as their outlines.
 */

const FLAT_M = 0.045;
/** A panel's frame shows round its colour. */
const FACE_SHARE = 0.95;
const FACE_ORDER = 7;
/** Under the things in the top view. */
const ROOF_ORDER = 1;
const RING_ORDER = 8;
const NUMBER_ORDER = 9;
const RING_PX = 3;
const EDGE_PX = 1.5;
const MARK_Z: [number, number] = [2, 0];

const untouched = () => null;

/** Each panel's face in its colour: one draw for them all. */
function Faces({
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

/** Each panel's number, one draw for them all. */
function Numbers({
  lit,
  matrices,
  flat,
  palette,
}: {
  lit: readonly PanelLit[];
  matrices: readonly Matrix4[];
  flat: boolean;
  palette: ThemePalette;
}) {
  const size = useThree((state) => state.size);
  const geometry = useMemo(() => numbersOf(lit, matrices), [lit, matrices]);
  const material = useMemo(() => numbersMaterial(palette), [palette]);
  material.uniforms.uScreen?.value.set(size.width, size.height);
  material.depthTest = !flat;
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => materialGone(material), [material]);
  return (
    <mesh
      geometry={geometry}
      material={material}
      renderOrder={NUMBER_ORDER}
      frustumCulled={false}
      raycast={untouched}
    />
  );
}

function Sides({
  matrices,
  colour,
  px,
  flat,
}: {
  matrices: readonly Matrix4[];
  colour: string;
  px: number;
  flat: boolean;
}) {
  const points = useMemo(() => sidesOf(matrices), [matrices]);
  if (points.length === 0) return null;
  return (
    <Line
      key={points.length}
      points={points}
      segments
      color={colour}
      lineWidth={px}
      depthTest={!flat}
      renderOrder={RING_ORDER}
    />
  );
}

function RoofSun({
  roof,
  flat,
  palette,
  from,
}: {
  roof: RoofSunDrawn;
  flat: boolean;
  palette: ThemePalette;
  from: number;
}) {
  const geometry = useMemo(() => groundOf(roof, flat), [roof, flat]);
  const material = useMemo(() => roofSunMaterial(roof, palette, from), [roof, palette, from]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => materialGone(material), [material]);
  return (
    <mesh geometry={geometry} material={material} renderOrder={ROOF_ORDER} raycast={untouched} />
  );
}

/** What the place tapped keeps of its sun, beside it. */
function Spot({
  at,
  text,
  flat,
  layer,
}: {
  at: ModelPoint;
  text: string;
  flat: boolean;
  layer: RefObject<HTMLDivElement | null>;
}) {
  return (
    <Html
      position={[at.east, flat ? FLAT_M : at.up, -at.north]}
      center
      portal={layer as RefObject<HTMLElement>}
      zIndexRange={MARK_Z}
    >
      <span className="hg-panels-sun-spot" role="status">
        {text}
      </span>
    </Html>
  );
}

export const StudioPanelSun = memo(function StudioPanelSun({
  drawn,
  rows,
  flat,
  palette,
  say,
  layer,
}: {
  drawn: PanelsSunDrawn;
  rows: readonly PanelRowShown[];
  flat: boolean;
  palette: ThemePalette;
  /** A share in whole percent, in words. */
  say: (percent: number) => string;
  layer: RefObject<HTMLDivElement | null>;
}) {
  const lit = useMemo(() => litIn(rows, drawn), [rows, drawn]);
  const matrices = useMemo(() => facesOf(rows, drawn, flat), [rows, drawn, flat]);
  const { below, mates, spot } = drawn;
  const under = useMemo(
    () => (below === null ? [] : matrices.filter((_, i) => (lit[i]?.share ?? 1) < below)),
    [matrices, lit, below],
  );
  const beside = useMemo(
    () =>
      mates.size === 0
        ? []
        : matrices.filter((_, i) => {
            const panel = lit[i];
            return panel !== undefined && mates.get(panel.row.id)?.has(panel.cell) === true;
          }),
    [matrices, lit, mates],
  );
  return (
    <group name="panels-sun">
      {drawn.show === 'roof' ? (
        <>
          {drawn.roofs.map((roof) => (
            <RoofSun
              key={`${roof.west}:${roof.south}`}
              {...{ roof, flat, palette }}
              from={drawn.from}
            />
          ))}
          <Sides {...{ matrices, flat }} colour={palette['scene-mark']} px={EDGE_PX} />
        </>
      ) : (
        <>
          {matrices.length === 0 ? null : (
            <>
              <Faces {...{ lit, matrices, palette }} />
              <Numbers {...{ lit, matrices, flat, palette }} />
            </>
          )}
          <Sides matrices={beside} flat={flat} colour={palette['scene-setback']} px={RING_PX} />
          <Sides matrices={under} flat={flat} colour={palette['scene-bad']} px={RING_PX} />
        </>
      )}
      {spot === null ? null : <Spot at={spot.at} text={say(spot.percent)} {...{ flat, layer }} />}
    </group>
  );
});
