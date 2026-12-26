'use client';
import type { ThemePalette } from '@raylinea/theme';
import { Html, Line } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import { DoubleSide, MeshBasicMaterial, Shape, ShapeGeometry, Vector2 } from 'three';
import { type MeasureInScene, middle, type ScenePoint } from './measure-in-scene';
import { inLayer } from './row-marks-layer';
import { StudioLengthLabel } from './StudioLengthLabel';
import { lengthLook } from './StudioObjectMarks';

/** A closed shape's fill: the line's colour, faint, so the roof under it still reads. */
const FILL_OPACITY = 0.18;
const DASH = { dashed: true, dashSize: 0.6, gapSize: 0.4 } as const;

/**
 * Measure's marks in the scene (owner 2026-12-11, board B): the path drawn as a roof's lengths are,
 * a dot at each point (the first larger while a tap on it closes the shape), each side's length at
 * its middle, the live dashed line to the pointer, a closed shape's faint fill, and a height's rise
 * and flat run. Only read: a press on a dot is the map's, which drags it.
 */
export function MeasureMark({
  measure,
  palette,
}: {
  measure: MeasureInScene | null;
  palette: ThemePalette;
}) {
  if (measure === null) return null;
  const { layer } = measure;
  const line = palette['scene-line'];
  // In the see-through pass, as LiDAR's own outlines: a scan drawn there never covers them.
  const look = {
    lineWidth: lengthLook.widthPx,
    transparent: true,
    depthTest: false,
    renderOrder: lengthLook.order,
  };
  return (
    <group>
      {measure.closed ? <ShapeFill points={measure.dots} colour={line} /> : null}
      {measure.path.length > 1 ? <Line points={[...measure.path]} color={line} {...look} /> : null}
      {measure.live === null ? null : (
        <Line points={[measure.live.from, measure.live.to]} color={line} {...look} {...DASH} />
      )}
      {measure.rise === null ? null : (
        <>
          <Line
            points={[measure.rise.top, measure.rise.corner]}
            color={palette['scene-sun-gold']}
            {...look}
          />
          <Line points={[measure.rise.corner, measure.rise.low]} color={line} {...look} {...DASH} />
          <Figure
            at={middle(measure.rise.top, measure.rise.corner)}
            text={measure.rise.riseText}
            layer={layer}
          />
          <Figure
            at={middle(measure.rise.corner, measure.rise.low)}
            text={measure.rise.flatText}
            layer={layer}
          />
        </>
      )}
      {measure.dots.map((at, i) => (
        <Html
          // biome-ignore lint/suspicious/noArrayIndexKey: a point is its place in the path
          key={i}
          position={[...at]}
          center
          {...inLayer(layer)}
          className="hg-measure-mark"
        >
          <span
            className="hg-measure-dot"
            data-first={i === 0 && measure.closable}
            data-held={measure.held === i}
            aria-hidden
          />
        </Html>
      ))}
      {measure.sides.map((side, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a side is its place in the path
        <Figure key={i} at={side.at} text={side.text} layer={layer} />
      ))}
      {measure.live === null ? null : (
        <>
          <Html
            position={[...measure.live.to]}
            center
            {...inLayer(layer)}
            className="hg-measure-mark"
          >
            <span
              className="hg-measure-dot"
              data-aim={true}
              data-snap={measure.live.snap}
              aria-hidden
            />
          </Html>
          <Figure at={measure.live.to} text={measure.live.text} live layer={layer} />
        </>
      )}
    </group>
  );
}

function Figure({
  at,
  text,
  live,
  layer,
}: {
  at: ScenePoint;
  text: string;
  live?: boolean;
  layer: MeasureInScene['layer'];
}) {
  return (
    <Html position={[...at]} center {...inLayer(layer)} className="hg-measure-mark">
      <span className="hg-measure-figure" data-live={live === true}>
        <StudioLengthLabel text={text} kind="traced" live onOpen={null} />
      </span>
    </Html>
  );
}

/** The closed shape, flat at its points' mean height, under its lines. */
function ShapeFill({ points, colour }: { points: readonly ScenePoint[]; colour: string }) {
  const geometry = useMemo(() => {
    // Drawn on the plan's x and y, then laid flat: y is north, the scene's minus z.
    const shape = new Shape(points.map(([east, , minusNorth]) => new Vector2(east, -minusNorth)));
    return new ShapeGeometry(shape);
  }, [points]);
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        color: colour,
        transparent: true,
        opacity: FILL_OPACITY,
        depthTest: false,
        depthWrite: false,
        side: DoubleSide,
      }),
    [colour],
  );
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  const upM = points.reduce((sum, p) => sum + p[1], 0) / Math.max(1, points.length);
  return (
    <mesh
      geometry={geometry}
      material={material}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, upM, 0]}
      renderOrder={lengthLook.order}
    />
  );
}
