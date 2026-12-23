'use client';
import type { PanelRowShown, WeatherDrawn } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import { studioWeatherWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import type { ThemePalette } from '@raylinea/theme';
import { useFormat } from '@raylinea/ui';
import { Html, Line } from '@react-three/drei';
import { memo, type RefObject, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  CircleGeometry,
  DoubleSide,
  type InstancedMesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RingGeometry,
} from 'three';
import { inLayer } from './row-marks-layer';
import {
  barArrowsOf,
  flowsOf,
  type Point3,
  petalsOf,
  sceneOf,
  snowMarkAt,
  snowMatricesOf,
  stormArrowsOf,
  stripsOf,
  windArrowsOf,
} from './weather-scene';
import { barMarkOf } from './weather-units';

/**
 * The weather played on the customer's own roofs, for the chip shown: the
 * wind's sides round the roofs and its arrows over them, a storm's arrows from every side, the edge
 * strips, the water running to the drains, the longest bar growing in the sun, the deepest snow on the
 * panels. Nothing here is picked by a finger.
 */

const untouched = () => null;
const PX = { arrow: 2.5, bar: 6 } as const;
const PETAL_OPACITY = { rest: 0.6, picked: 0.95 } as const;
/** A drain's dark middle and its white ring, m. */
const DRAIN = { inner: 0.42, outer: 0.56 } as const;
const CM = 100;
/** The bar's growth is drawn as arrows this long out of each end, m; its true number is written. */
const GROWS_DRAWN_M = 0.75;
const MARK_UP_M = 0.15;

function useWeatherMaterials(palette: ThemePalette) {
  const made = useMemo(
    () => ({
      petal: new MeshBasicMaterial({
        color: palette['scene-panel-offer'],
        transparent: true,
        opacity: PETAL_OPACITY.rest,
        depthWrite: false,
        side: DoubleSide,
      }),
      picked: new MeshBasicMaterial({
        color: palette['scene-panel-offer'],
        transparent: true,
        opacity: PETAL_OPACITY.picked,
        depthWrite: false,
        side: DoubleSide,
      }),
      // Opaque, so where two strips meet at a corner the colour stays one.
      strip: new MeshBasicMaterial({
        color: palette['scene-setback'],
        side: DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
      drain: new MeshBasicMaterial({ color: palette['scene-shade'], side: DoubleSide }),
      ring: new MeshBasicMaterial({ color: palette['scene-mark'], side: DoubleSide }),
      snow: new MeshStandardMaterial({
        color: palette['scene-mark'],
        roughness: 0.95,
        side: DoubleSide,
      }),
    }),
    [palette],
  );
  useEffect(
    () => () => {
      for (const material of Object.values(made)) material.dispose();
    },
    [made],
  );
  return made;
}

/** A mark over the roof: the bar's growth, the snow's depth. */
function Mark({
  at,
  text,
  layer,
}: {
  at: Point3;
  text: string;
  layer: RefObject<HTMLDivElement | null>;
}) {
  return (
    <Html position={at} center {...inLayer(layer)}>
      <span className="hg-weather-mark">{text}</span>
    </Html>
  );
}

function Strokes({ points, colour, px }: { points: Point3[]; colour: string; px: number }) {
  if (points.length === 0) return null;
  return <Line key={points.length} points={points} segments color={colour} lineWidth={px} />;
}

/** The wind's sides as petals round the roofs, the side looked at the brightest. */
function Rose({
  drawn,
  materials,
}: {
  drawn: WeatherDrawn;
  materials: ReturnType<typeof useWeatherMaterials>;
}) {
  const rest = useMemo(() => petalsOf(drawn, false), [drawn]);
  const picked = useMemo(() => petalsOf(drawn, true), [drawn]);
  useEffect(
    () => () => {
      rest.dispose();
      picked.dispose();
    },
    [rest, picked],
  );
  return (
    <>
      <mesh geometry={rest} material={materials.petal} raycast={untouched} />
      <mesh geometry={picked} material={materials.picked} raycast={untouched} />
    </>
  );
}

function Strips({
  drawn,
  materials,
}: {
  drawn: WeatherDrawn;
  materials: ReturnType<typeof useWeatherMaterials>;
}) {
  const geometry = useMemo(() => stripsOf(drawn), [drawn]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return <mesh geometry={geometry} material={materials.strip} raycast={untouched} />;
}

function Drains({
  drawn,
  materials,
}: {
  drawn: WeatherDrawn;
  materials: ReturnType<typeof useWeatherMaterials>;
}) {
  const shapes = useMemo(
    () => ({
      disc: new CircleGeometry(DRAIN.inner, 24),
      ring: new RingGeometry(DRAIN.inner, DRAIN.outer, 24),
    }),
    [],
  );
  useEffect(
    () => () => {
      shapes.disc.dispose();
      shapes.ring.dispose();
    },
    [shapes],
  );
  return (
    <>
      {drawn.drains.map((drain) => (
        <group
          key={`${drain.east}:${drain.north}`}
          position={sceneOf(drain)}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <mesh geometry={shapes.disc} material={materials.drain} raycast={untouched} />
          <mesh geometry={shapes.ring} material={materials.ring} raycast={untouched} />
        </group>
      ))}
    </>
  );
}

function Snow({
  rows,
  depthM,
  material,
}: {
  rows: readonly PanelRowShown[];
  depthM: number;
  material: MeshStandardMaterial;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const matrices = useMemo(() => snowMatricesOf(rows, depthM), [rows, depthM]);
  const box = useMemo(() => new BoxGeometry(1, 1, 1), []);
  useEffect(() => () => box.dispose(), [box]);
  useLayoutEffect(() => {
    const at = mesh.current;
    if (at === null) return;
    for (const [i, matrix] of matrices.entries()) at.setMatrixAt(i, matrix);
    at.count = matrices.length;
    at.instanceMatrix.needsUpdate = true;
    at.computeBoundingSphere();
  }, [matrices]);
  if (matrices.length === 0) return null;
  // The count alone makes the mesh: a light or dark switch gives it a new material, its boxes kept.
  return (
    <instancedMesh
      key={matrices.length}
      ref={mesh}
      args={[undefined, undefined, matrices.length]}
      geometry={box}
      material={material}
      castShadow
      receiveShadow
      raycast={untouched}
    />
  );
}

export const StudioWeatherPlay = memo(function StudioWeatherPlay({
  drawn,
  rows,
  palette,
  units,
  layer,
}: {
  drawn: WeatherDrawn;
  /** The panels the snow lies on. */
  rows: readonly PanelRowShown[];
  palette: ThemePalette;
  units: MeasurementSystem;
  /** The page's layer the marks are written into. */
  layer: RefObject<HTMLDivElement | null>;
}) {
  const t = useTranslate();
  const format = useFormat();
  const words = useMemo(() => studioWeatherWords(t), [t]);
  const materials = useWeatherMaterials(palette);
  const { on, bar, snowCm } = drawn;
  const wind = useMemo(() => (on === 'wind' ? windArrowsOf(drawn) : []), [on, drawn]);
  const storm = useMemo(() => (on === 'storms' ? stormArrowsOf(drawn) : []), [on, drawn]);
  const flows = useMemo(() => (on === 'rain' ? flowsOf(drawn) : []), [on, drawn]);
  const grows = useMemo(
    () => (on === 'heat' && bar !== null ? barArrowsOf(bar, GROWS_DRAWN_M) : []),
    [on, bar],
  );
  if (on === null) return null;
  const depthM = snowCm === null ? 0 : snowCm / CM;
  const snowAt = on === 'snow' && depthM > 0 ? snowMarkAt(rows, depthM) : null;
  return (
    <group name="weather">
      {on === 'wind' && drawn.rose !== null ? <Rose drawn={drawn} materials={materials} /> : null}
      <Strokes points={wind} colour={palette['scene-mark']} px={PX.arrow} />
      <Strokes points={storm} colour={palette['scene-mark']} px={PX.arrow} />
      {on === 'edges' ? <Strips drawn={drawn} materials={materials} /> : null}
      {on === 'rain' ? <Drains drawn={drawn} materials={materials} /> : null}
      <Strokes points={flows} colour={palette['scene-kind-water']} px={PX.arrow} />
      {on === 'heat' && bar !== null ? (
        <>
          <Line
            points={[sceneOf(bar.from), sceneOf(bar.to)]}
            color={palette['scene-panel-offer']}
            lineWidth={PX.bar}
          />
          <Strokes points={grows} colour={palette['scene-setback']} px={PX.bar / 2} />
          <Mark
            at={sceneOf({
              east: (bar.from.east + bar.to.east) / 2,
              north: (bar.from.north + bar.to.north) / 2,
              up: (bar.from.up + bar.to.up) / 2 + MARK_UP_M,
            })}
            text={barMarkOf({ words, format, units }, bar.lengthM, bar.growthMm)}
            layer={layer}
          />
        </>
      ) : null}
      {on === 'snow' && depthM > 0 ? (
        <Snow rows={rows} depthM={depthM} material={materials.snow} />
      ) : null}
      {snowAt === null || snowCm === null ? null : (
        <Mark at={snowAt} text={format.withUnit(snowCm, 'cm')} layer={layer} />
      )}
    </group>
  );
});
