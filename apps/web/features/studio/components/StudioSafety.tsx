'use client';
import type { SafetyDrawn } from '@raylinea/data/react';
import type { ThemePalette } from '@raylinea/theme';
import { Line } from '@react-three/drei';
import { memo, useEffect, useMemo } from 'react';
import {
  BoxGeometry,
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Matrix4,
  Quaternion,
  ShapeUtils,
  Vector2,
  Vector3,
} from 'three';
import { thinCastDepthOf } from '../../../lib/scene/sun-shadow-filter';

/**
 * Safety on the roofs: rails with their posts, lifelines, lightning rods, and the
 * areas kept free — solid in 3D, lines on the map from above — and the edges with nothing that stops a
 * fall, in the edge gap's own orange.
 */

type Point = SafetyDrawn['rods'][number]['at'];
type LineDrawn = SafetyDrawn['lines'][number];

/** A rail's post, every so often; its two bars; a lifeline's rope between two posts. In metres. */
const POST_EVERY_M = 2;
const POST_M = 0.05;
const BAR_M = 0.04;
/** Its bars at these shares of its height. */
const MIDDLE = 0.5;
const BARS = [1, MIDDLE] as const;
const ROPE_M = 0.02;
const ROD_M = 0.06;
const ROUND = 10;
const AXES = 3;
const ROPE_DASH_M = 0.3;
const ROPE_GAP_M = 0.2;
const AREA_DASH_M = 0.25;
const AREA_GAP_M = 0.18;
/** On the map: over the picture and the things, under the marks. */
const FLAT_M = 0.05;
const FLAT_ORDER = 5;
const LINE_PX = 3;
const PICKED_PX = 5;
const OPEN_PX = 3;
const AREA_OPACITY = 0.46;
const CROSS_PX = 1.5;
/** A tick across a rail seen from above, this long. */
const TICK_M = 0.4;

const placed = (at: Point, up: number): [number, number, number] => [at.east, up, -at.north];

const untouched = () => null;

/** One bar between two places, as a box laid along them. */
function barBetween(from: Vector3, to: Vector3, thick: number): Matrix4 {
  const along = new Vector3().subVectors(to, from);
  const turn = new Quaternion().setFromUnitVectors(new Vector3(1, 0, 0), along.clone().normalize());
  const middle = new Vector3().addVectors(from, to).multiplyScalar(MIDDLE);
  return new Matrix4().compose(middle, turn, new Vector3(along.length(), thick, thick));
}

/**
 * The solid parts of a rail or a lifeline: its posts, from the wall's top where a rail stands on one, and
 * what runs between them. On a wall as high as the rail only its top bar shows, laid on the wall.
 */
function partsOf({ kind, from, to, heightM, wallM }: LineDrawn): readonly Matrix4[] {
  const length = Math.hypot(to.east - from.east, to.north - from.north);
  const at = (share: number, high: number) =>
    new Vector3(
      from.east + (to.east - from.east) * share,
      from.up + (to.up - from.up) * share + high,
      -(from.north + (to.north - from.north) * share),
    );
  const spans = kind === 'rail' ? Math.max(1, Math.round(length / POST_EVERY_M)) : 1;
  const topM = Math.max(heightM, wallM);
  const posts =
    topM === wallM
      ? []
      : Array.from({ length: spans + 1 }, (_, i) =>
          barBetween(at(i / spans, wallM), at(i / spans, topM), POST_M),
        );
  const highs = (kind === 'rail' ? BARS : [1])
    .map((share) => topM * share)
    .filter((high) => high >= wallM);
  const thick = kind === 'rail' ? BAR_M : ROPE_M;
  if (length < BAR_M) return posts;
  return [...posts, ...highs.map((high) => barBetween(at(0, high), at(1, high), thick))];
}

const Solid = memo(function Solid({
  drawn,
  palette,
}: {
  drawn: SafetyDrawn;
  palette: ThemePalette;
}) {
  const shapes = useMemo(
    () => ({
      box: new BoxGeometry(1, 1, 1),
      round: new CylinderGeometry(MIDDLE, MIDDLE, 1, ROUND),
      depth: thinCastDepthOf(),
    }),
    [],
  );
  useEffect(
    () => () => {
      for (const each of Object.values(shapes)) each.dispose();
    },
    [shapes],
  );
  const colourOf = (picked: boolean) => palette[picked ? 'scene-line' : 'scene-sun-gold'];
  return (
    <>
      {drawn.lines.map((line) =>
        partsOf(line).map((matrix, i) => (
          <mesh
            // biome-ignore lint/suspicious/noArrayIndexKey: a part is its place in its rail
            key={`${line.id}:${i}`}
            geometry={shapes.box}
            matrix={matrix}
            matrixAutoUpdate={false}
            customDepthMaterial={shapes.depth}
            castShadow
            raycast={untouched}
          >
            <meshStandardMaterial color={colourOf(line.picked)} roughness={0.55} metalness={0.2} />
          </mesh>
        )),
      )}
      {drawn.rods.map(({ id, at, heightM, picked }) => (
        <mesh
          key={id}
          geometry={shapes.round}
          position={placed(at, at.up + heightM / 2)}
          scale={[ROD_M, heightM, ROD_M]}
          customDepthMaterial={shapes.depth}
          castShadow
          raycast={untouched}
        >
          <meshStandardMaterial
            color={palette[picked ? 'scene-line' : 'scene-roof-galvanised']}
            roughness={0.35}
            metalness={0.7}
          />
        </mesh>
      ))}
    </>
  );
});

/** A rail seen from above: its line, with a tick at each post. */
function ticksOf({ from, to }: LineDrawn): [number, number, number][] {
  const [e, n] = [to.east - from.east, to.north - from.north];
  const length = Math.hypot(e, n) || 1;
  const spans = Math.max(1, Math.round(length / POST_EVERY_M));
  const side = { east: (-n / length) * (TICK_M / 2), north: (e / length) * (TICK_M / 2) };
  return Array.from({ length: spans + 1 }, (_, i) => {
    const at = { east: from.east + (e * i) / spans, north: from.north + (n * i) / spans };
    return [
      [at.east - side.east, FLAT_M, -(at.north - side.north)],
      [at.east + side.east, FLAT_M, -(at.north + side.north)],
    ] as [number, number, number][];
  }).flat();
}

const OnMap = memo(function OnMap({
  drawn,
  palette,
}: {
  drawn: SafetyDrawn;
  palette: ThemePalette;
}) {
  return (
    <>
      {drawn.lines.map((line) => {
        const colour = palette[line.picked ? 'scene-line' : 'scene-sun-gold'];
        const look = {
          color: colour,
          lineWidth: line.picked ? PICKED_PX : LINE_PX,
          depthTest: false,
          renderOrder: FLAT_ORDER,
        };
        return (
          <group key={line.id}>
            <Line
              points={[placed(line.from, FLAT_M), placed(line.to, FLAT_M)]}
              {...look}
              dashed={line.kind === 'lifeline'}
              dashSize={ROPE_DASH_M}
              gapSize={ROPE_GAP_M}
            />
            {line.kind === 'rail' ? <Line points={ticksOf(line)} segments {...look} /> : null}
          </group>
        );
      })}
    </>
  );
});

/** The areas kept free: a pale floor with its outline, on the roof. */
function Areas({
  drawn,
  flat,
  palette,
}: {
  drawn: SafetyDrawn;
  flat: boolean;
  palette: ThemePalette;
}) {
  const geometry = useMemo(() => {
    const positions: number[] = [];
    const indices: number[] = [];
    for (const { corners } of drawn.areas) {
      const base = positions.length / AXES;
      for (const corner of corners)
        positions.push(...placed(corner, (flat ? 0 : corner.up) + FLAT_M));
      const ring = corners.map(({ east, north }) => new Vector2(east, north));
      for (const [a = 0, b = 0, c = 0] of ShapeUtils.triangulateShape(ring, [])) {
        indices.push(base + a, base + b, base + c);
      }
    }
    const made = new BufferGeometry();
    made.setAttribute('position', new Float32BufferAttribute(positions, AXES));
    made.setIndex(indices);
    return made;
  }, [drawn.areas, flat]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <>
      <mesh geometry={geometry} renderOrder={1} raycast={untouched}>
        <meshBasicMaterial
          color={palette['scene-shade']}
          transparent
          opacity={AREA_OPACITY}
          depthWrite={false}
          side={DoubleSide}
          toneMapped={false}
        />
      </mesh>
      {drawn.areas.map(({ id, corners, picked }) => {
        const [a, b, c, d] = corners;
        if (a === undefined || b === undefined || c === undefined || d === undefined) return null;
        const up = (at: Point) => placed(at, (flat ? 0 : at.up) + FLAT_M);
        const look = {
          color: palette[picked ? 'scene-line' : 'scene-mark'],
          lineWidth: picked ? LINE_PX : 2,
          depthTest: !flat,
          renderOrder: FLAT_ORDER,
        };
        return (
          <group key={id}>
            <Line
              points={[...corners, a].map(up)}
              {...look}
              dashed
              dashSize={AREA_DASH_M}
              gapSize={AREA_GAP_M}
            />
            <Line points={[up(a), up(c), up(b), up(d)]} segments {...look} lineWidth={CROSS_PX} />
          </group>
        );
      })}
    </>
  );
}

export const StudioSafety = memo(function StudioSafety({
  drawn,
  flat,
  palette,
}: {
  drawn: SafetyDrawn;
  /** The top view: everything lies on the map. */
  flat: boolean;
  palette: ThemePalette;
}) {
  return (
    <group name="panels-safety">
      {drawn.areas.length === 0 ? null : <Areas {...{ drawn, flat, palette }} />}
      {flat ? <OnMap {...{ drawn, palette }} /> : <Solid {...{ drawn, palette }} />}
      {drawn.open.map(([from, to]) => (
        <Line
          key={`${from.east},${from.north},${to.east},${to.north}`}
          points={[
            placed(from, (flat ? 0 : from.up) + FLAT_M),
            placed(to, (flat ? 0 : to.up) + FLAT_M),
          ]}
          color={palette['scene-setback']}
          lineWidth={OPEN_PX}
          depthTest={!flat}
          renderOrder={FLAT_ORDER}
        />
      ))}
    </group>
  );
});
