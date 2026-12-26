'use client';
import type { PanelsDrawn, ScenePlate } from '@raylinea/data/react';
import type { ThemePalette } from '@raylinea/theme';
import { ShellGlyph } from '@raylinea/ui';
import { Html, Line } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { memo, type RefObject, useEffect, useMemo, useRef } from 'react';
import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  ShaderMaterial,
  ShapeUtils,
  Vector2,
} from 'three';

/**
 * What lies on the roofs under the panels: the light that goes over a roof while its
 * layout is worked out, and the floor a person gets to, green, from the mark where people come up.
 */

const AXES = 3;
/** Over the picture and the roof's top, under every thing and every panel. */
const LIFT_M = 0.03;
const ORDER = 1;
const WALKED_OPACITY = 0.46;
const LIT_OPACITY = 0.42;
const LIT_LINE_PX = 2;
/** The light crosses the roofs in this time, and starts again. */
const SWEEP_S = 1.6;
/** The marks on the map stand under the studio's own controls. */
const MARK_Z = [2, 0];

/** Polygons on their roofs, one mesh for them all. */
function plateGeometry(plates: readonly ScenePlate[], flat: boolean): BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const { corners } of plates) {
    const base = positions.length / AXES;
    const ring = corners.map((corner) => new Vector2(corner.east, corner.north));
    for (const corner of corners) {
      positions.push(corner.east, (flat ? 0 : corner.up) + LIFT_M, -corner.north);
    }
    for (const [a = 0, b = 0, c = 0] of ShapeUtils.triangulateShape(ring, [])) {
      indices.push(base + a, base + b, base + c);
    }
  }
  const made = new BufferGeometry();
  made.setAttribute('position', new Float32BufferAttribute(positions, AXES));
  made.setIndex(indices);
  return made;
}

/** Pieces of the roofs' tops, one mesh: each piece with the holes in it. */
function groundGeometry(ground: PanelsDrawn['lit'], flat: boolean): BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const { outer, holes } of ground) {
    const base = positions.length / AXES;
    const rings = [outer, ...holes];
    for (const { east, north, up } of rings.flat()) {
      positions.push(east, (flat ? 0 : up) + LIFT_M, -north);
    }
    const [around = [], ...inside] = rings.map((ring) =>
      ring.map(({ east, north }) => new Vector2(east, north)),
    );
    for (const [a = 0, b = 0, c = 0] of ShapeUtils.triangulateShape(around, inside)) {
      indices.push(base + a, base + b, base + c);
    }
  }
  const made = new BufferGeometry();
  made.setAttribute('position', new Float32BufferAttribute(positions, AXES));
  made.setIndex(indices);
  return made;
}

/** The walked floor, one mesh, its triangles as the way brought them. */
function walkedGeometry(walked: PanelsDrawn['walked']): BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const { outer, holes, triangles } of walked) {
    const base = positions.length / AXES;
    for (const { east, north, up } of [outer, ...holes].flat()) positions.push(east, up, -north);
    for (const corner of triangles) indices.push(base + corner);
  }
  const made = new BufferGeometry();
  made.setAttribute('position', new Float32BufferAttribute(positions, AXES));
  made.setIndex(indices);
  return made;
}

const VERTEX = `
varying float vEast;
void main() {
  vEast = position.x;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

/* A bright line goes over the roofs from west to east, its light fading behind it. */
const FRAGMENT = `
uniform vec3 uLight;
uniform vec3 uLine;
uniform float uWest;
uniform float uEast;
uniform float uAt;
uniform float uMoves;
varying float vEast;
void main() {
  float trail = (uEast - uWest) * 0.35;
  float front = mix(uWest, uEast + trail, uAt);
  float behind = front - vEast;
  float glow = behind < 0.0 ? 0.0 : max(0.0, 1.0 - behind / trail);
  float line = 1.0 - smoothstep(0.0, fwidth(vEast) * 1.6, abs(behind));
  float alpha = mix(0.24, 0.1 + 0.5 * glow * glow, uMoves);
  gl_FragColor = vec4(mix(uLight, uLine, line * uMoves), max(alpha, line * uMoves * 0.9));
  #include <colorspace_fragment>
}`;

/** A soft light over the roofs while *Placing panels…* stands on the card; still where the device asks. */
const Sweep = memo(function Sweep({
  plates,
  flat,
  still,
  palette,
}: {
  plates: readonly ScenePlate[];
  flat: boolean;
  still: boolean;
  palette: ThemePalette;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const started = useRef<number | null>(null);
  const geometry = useMemo(() => plateGeometry(plates, flat), [plates, flat]);
  const material = useMemo(() => {
    const easts = plates.flatMap((plate) => plate.corners.map((corner) => corner.east));
    return new ShaderMaterial({
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      uniforms: {
        uLight: { value: new Color(palette['scene-panel-offer']) },
        uLine: { value: new Color(palette['scene-mark']) },
        uWest: { value: Math.min(...easts) },
        uEast: { value: Math.max(...easts) },
        uAt: { value: 0 },
        uMoves: { value: still ? 0 : 1 },
      },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
    });
  }, [plates, palette, still]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => invalidate(), [invalidate]);
  useFrame(({ clock }) => {
    if (still) return;
    started.current ??= clock.elapsedTime;
    const at = ((clock.elapsedTime - started.current) / SWEEP_S) % 1;
    const { uAt } = material.uniforms;
    if (uAt !== undefined) uAt.value = at;
    invalidate();
  });
  return <mesh geometry={geometry} material={material} renderOrder={ORDER} raycast={untouched} />;
});

const untouched = () => null;

/** The floor a person gets to, one mesh. */
const Walked = memo(function Walked({
  walked,
  flat,
  palette,
}: {
  walked: PanelsDrawn['walked'];
  flat: boolean;
  palette: ThemePalette;
}) {
  const geometry = useMemo(() => walkedGeometry(walked), [walked]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    // The top view lies every roof on the map: the same mesh, its heights taken away.
    <mesh
      geometry={geometry}
      scale-y={flat ? 0 : 1}
      position-y={LIFT_M}
      renderOrder={ORDER}
      raycast={untouched}
    >
      <meshBasicMaterial
        color={palette['scene-clear']}
        transparent
        opacity={WALKED_OPACITY}
        depthWrite={false}
        toneMapped={false}
        side={DoubleSide}
      />
    </mesh>
  );
});

/** The ground of the place pressed: lit, with a line round it, its holes left out. */
const Lit = memo(function Lit({
  lit,
  flat,
  palette,
}: {
  lit: PanelsDrawn['lit'];
  flat: boolean;
  palette: ThemePalette;
}) {
  const geometry = useMemo(() => groundGeometry(lit, flat), [lit, flat]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const rings = lit.flatMap(({ outer, holes }) => [outer, ...holes]);
  return (
    <>
      <mesh geometry={geometry} renderOrder={ORDER} raycast={untouched}>
        <meshBasicMaterial
          color={palette['scene-setback']}
          transparent
          opacity={LIT_OPACITY}
          depthWrite={false}
          depthTest={!flat}
          side={DoubleSide}
          toneMapped={false}
        />
      </mesh>
      {rings.map((ring) => {
        const [first] = ring;
        if (first === undefined) return null;
        return (
          <Line
            key={`${first.east},${first.north},${ring.length}`}
            points={[...ring, first].map(({ east, north, up }) => [
              east,
              (flat ? 0 : up) + LIFT_M,
              -north,
            ])}
            color={palette['scene-setback']}
            lineWidth={LIT_LINE_PX}
            depthTest={!flat}
            renderOrder={ORDER}
          />
        );
      })}
    </>
  );
});

export const StudioPanelsFloor = memo(function StudioPanelsFloor({
  drawn,
  flat,
  still,
  palette,
  layer,
}: {
  drawn: PanelsDrawn;
  /** The page's layer the person's mark is drawn into, over the roof's own lines. */
  layer: RefObject<HTMLDivElement | null>;
  /** The top view: everything lies on the map. */
  flat: boolean;
  /** The device asks for less motion. */
  still: boolean;
  palette: ThemePalette;
}) {
  const { placing, walked, waysUp, lit, safety } = drawn;
  return (
    <group name="panels-floor">
      {placing.length === 0 ? null : (
        <Sweep plates={placing} flat={flat} still={still} palette={palette} />
      )}
      {walked.length === 0 ? null : <Walked walked={walked} flat={flat} palette={palette} />}
      {lit.length === 0 ? null : <Lit lit={lit} flat={flat} palette={palette} />}
      {(flat ? safety.rods : []).map(({ id, at, picked }) => (
        <Html
          key={id}
          position={[at.east, 0, -at.north]}
          center
          portal={layer as RefObject<HTMLElement>}
          zIndexRange={MARK_Z}
          pointerEvents="none"
        >
          <span className="hg-panels-rod" data-picked={picked}>
            <ShellGlyph name="bolt" size="xs" tone="current" />
          </span>
        </Html>
      ))}
      {waysUp.map(({ at, upM }) => (
        <Html
          key={`${at.east},${at.north}`}
          position={[at.east, flat ? 0 : upM, -at.north]}
          center
          portal={layer as RefObject<HTMLElement>}
          zIndexRange={MARK_Z}
          pointerEvents="none"
        >
          <span className="hg-panels-way-up">
            <ShellGlyph name="person-standing" size="sm" tone="current" />
          </span>
        </Html>
      ))}
    </group>
  );
});
