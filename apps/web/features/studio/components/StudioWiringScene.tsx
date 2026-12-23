'use client';
import {
  type PanelRowShown,
  panelSpotsOf,
  type WiringDrawn,
  wallRunsOf,
} from '@raylinea/data/react';
import type { ThemePalette } from '@raylinea/theme';
import { useFrame, useThree } from '@react-three/fiber';
import { memo, type RefObject, useEffect, useMemo, useRef } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  MeshBasicMaterial,
} from 'three';
import { StudioWiringCases } from './StudioWiringCases';
import { WiringLines } from './StudioWiringLines';
import { cameraPoseOf, type SceneScreen, screenOfFrame } from './scene-screen';
import { arrowsOf, cableLinesOf, earthLinesOf, stringLinesOf } from './wiring-lines';
import type { WiringMarksHandle } from './wiring-marks-handle';
import { facesOnly, panelFacesOf, panelTintsOf } from './wiring-tint';

/**
 * The wiring in the scene (`T-M05-006`, boards `A2` to `A6`): each panel in its string's colour, the
 * string's line with its arrows, the cables on the roof and the walls, the inverters, and the walls in
 * the colour of their sun while an inverter is in hand.
 */

const XYZ = 3;
const RGBA = 4;
/** Over the solid panels, under the marks. */
const TINT_ORDER = 7;
const LINE_ORDER = { under: 8, line: 9, arrow: 10, wall: 3, flash: 8 } as const;
const STRING_PX = { under: 6.5, line: 3.6 } as const;
const CABLE_PX = { under: 5.6, line: 3, faint: 1.2 } as const;
/** How thick a cable in its pipe is on the house: from near it is drawn so. */
const PIPE_M = 0.024;
const UNDER_OPACITY = { string: 0.55, cable: 0.5 } as const;
const FAINT_OPACITY = 0.35;
const WALL_OPACITY = 0.55;
const PIT = { across: 0.15, sides: 24, up: 0.02 } as const;
/** In the top view the panels lie on the map; their colour lies on them. */
const FLAT_M = 0.055;
/** The white over panels that changed their string, and how long it takes to go. */
const FLASH = { opacity: 0.4, seconds: 0.9 } as const;
const untouched = () => null;

/** The colour over the panels: one mesh, and new colours alone as a string changes. */
function Tints({
  drawn,
  faces,
  palette,
}: {
  drawn: WiringDrawn;
  faces: ReturnType<typeof panelFacesOf>;
  palette: ThemePalette;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const geometry = useMemo(() => {
    const shape = new BufferGeometry();
    shape.setAttribute('position', new BufferAttribute(faces.positions, XYZ));
    shape.setIndex(new BufferAttribute(faces.index, 1));
    return shape;
  }, [faces]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const { strings, free, off, dark, look } = drawn;
  const colours = useMemo(
    () => panelTintsOf(faces, { strings, free, off, dark, look }, palette),
    [faces, strings, free, off, dark, look, palette],
  );
  useEffect(() => {
    geometry.setAttribute('color', new BufferAttribute(colours, RGBA));
    invalidate();
  }, [geometry, colours, invalidate]);
  return (
    <mesh name="wiring-tints" geometry={geometry} renderOrder={TINT_ORDER} raycast={untouched}>
      <meshBasicMaterial
        vertexColors
        transparent
        depthWrite={false}
        side={DoubleSide}
        toneMapped={false}
      />
    </mesh>
  );
}

/** White over the panels that changed their string, once; gone at once with less motion. */
function Flash({
  flash,
  faces,
  colour,
}: {
  flash: NonNullable<WiringDrawn['flash']>;
  faces: ReturnType<typeof panelFacesOf>;
  colour: string;
}) {
  const invalidate = useThree((state) => state.invalidate);
  /** When it began, by the scene's clock: the scene stood still before it, so a frame's own length is no measure. */
  const began = useRef<number | null>(null);
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        ...{ color: colour, transparent: true, depthWrite: false, side: DoubleSide },
        ...{ opacity: FLASH.opacity, toneMapped: false },
      }),
    [colour],
  );
  const geometry = useMemo(() => {
    const only = facesOnly(faces, flash.panels);
    const shape = new BufferGeometry();
    shape.setAttribute('position', new BufferAttribute(only.positions, XYZ));
    shape.setIndex(new BufferAttribute(only.index, 1));
    return shape;
  }, [faces, flash]);
  useEffect(() => {
    began.current = null;
    invalidate();
    return () => geometry.dispose();
  }, [geometry, invalidate]);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ clock }) => {
    began.current ??= clock.elapsedTime;
    const left = Math.max(0, 1 - (clock.elapsedTime - began.current) / FLASH.seconds);
    material.opacity = FLASH.opacity * left;
    if (left > 0) invalidate();
  });
  return <mesh {...{ geometry, material }} renderOrder={LINE_ORDER.flash} raycast={untouched} />;
}

/** The small arrows on the strings: which way the current goes. */
function Arrows({ points, colour }: { points: Float32Array; colour: string }) {
  const geometry = useMemo(() => {
    const shape = new BufferGeometry();
    shape.setAttribute('position', new BufferAttribute(points, XYZ));
    return shape;
  }, [points]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  if (points.length === 0) return null;
  return (
    <mesh geometry={geometry} renderOrder={LINE_ORDER.arrow} raycast={untouched}>
      <meshBasicMaterial
        color={colour}
        side={DoubleSide}
        transparent
        depthWrite={false}
        toneMapped={false}
        polygonOffset
        polygonOffsetFactor={-6}
        polygonOffsetUnits={-10}
      />
    </mesh>
  );
}

/** The walls in the colour of their sun: a band a person can reach, blue where it is cool. */
function Walls({
  walls,
  palette,
}: {
  walls: NonNullable<WiringDrawn['walls']>;
  palette: ThemePalette;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const geometry = useMemo(() => {
    const points: number[] = [];
    const colours: number[] = [];
    for (const { tone, corners } of wallRunsOf(walls)) {
      const { r, g, b } = new Color(palette[`scene-wall-${tone}`]);
      const [a, c, d, e] = corners;
      for (const { east, north, up } of [a, c, e, a, e, d]) {
        points.push(east, up, -north);
        colours.push(r, g, b);
      }
    }
    const shape = new BufferGeometry();
    shape.setAttribute('position', new Float32BufferAttribute(points, XYZ));
    shape.setAttribute('color', new Float32BufferAttribute(colours, XYZ));
    return shape;
  }, [walls, palette]);
  useEffect(() => {
    invalidate();
    return () => geometry.dispose();
  }, [geometry, invalidate]);
  return (
    <mesh geometry={geometry} renderOrder={LINE_ORDER.wall} raycast={untouched}>
      <meshBasicMaterial
        vertexColors
        transparent
        opacity={WALL_OPACITY}
        side={DoubleSide}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

/** The cables, those that step back as thin lines, and the green wires to the earth pits. */
function Cables({
  drawn,
  flat,
  palette,
}: {
  drawn: WiringDrawn;
  flat: boolean;
  palette: ThemePalette;
}) {
  const { cables, look, pits } = drawn;
  const near = useMemo(
    () => cableLinesOf({ look, cables: cables.filter(({ faint }) => !faint) }, palette, flat),
    [cables, look, palette, flat],
  );
  const far = useMemo(
    () => cableLinesOf({ look, cables: cables.filter(({ faint }) => faint) }, palette, flat),
    [cables, look, palette, flat],
  );
  const earth = useMemo(() => earthLinesOf(pits, palette, flat), [pits, palette, flat]);
  const under = {
    ...{ wide: CABLE_PX.under, opacity: UNDER_OPACITY.cable, order: LINE_ORDER.under },
    colour: palette['scene-wire-under'],
  };
  const line = { wide: CABLE_PX.line, opacity: 1, order: LINE_ORDER.line };
  return (
    <>
      <WiringLines lines={near} {...under} />
      <WiringLines lines={near} {...line} />
      {flat ? null : <WiringLines lines={near} {...line} wide={PIPE_M} inM />}
      <WiringLines lines={far} {...line} wide={CABLE_PX.faint} opacity={FAINT_OPACITY} />
      <WiringLines lines={earth} {...under} />
      <WiringLines lines={earth} {...line} />
      {pits.map(({ of, kept, at }) => (
        <mesh
          key={`${of}:${kept}`}
          position={[at.east, flat ? FLAT_M : PIT.up, -at.north]}
          rotation-x={-Math.PI / 2}
          raycast={untouched}
        >
          <circleGeometry args={[PIT.across, PIT.sides]} />
          <meshBasicMaterial color={palette['scene-roof-brown']} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

export const StudioWiringScene = memo(function StudioWiringScene({
  drawn,
  rows,
  flat,
  still,
  palette,
  handle,
  screen,
}: {
  drawn: WiringDrawn;
  /** The design's panels, as the scene draws them. */
  rows: readonly PanelRowShown[];
  flat: boolean;
  still: boolean;
  palette: ThemePalette;
  /** The marks over the wiring, which hear each frame where the view stands. */
  handle: RefObject<WiringMarksHandle | null>;
  screen: SceneScreen;
}) {
  const { camera, size } = useThree();
  const invalidate = useThree((state) => state.invalidate);
  const { here, look, flash, walls } = drawn;
  // Another step has one mark of it: where an inverter stands in the way.
  const marked = here || drawn.no !== null;
  useFrame(() => {
    if (marked) {
      handle.current?.frame(screenOfFrame(screen, camera, size), size, cameraPoseOf(camera));
    }
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: the step's first frame tells its marks
  useEffect(() => invalidate(), [marked, flat, invalidate]);
  const shown = here ? rows : NONE;
  const faces = useMemo(() => panelFacesOf(shown, flat ? FLAT_M : null), [shown, flat]);
  const spots = useMemo(() => panelSpotsOf(shown), [shown]);
  // Of the strings alone: a thing that is carried draws none of a big site's lines again.
  const { strings } = drawn;
  const lines = useMemo(
    () => stringLinesOf({ strings, look }, spots, palette, flat),
    [strings, look, spots, palette, flat],
  );
  const arrows = useMemo(() => arrowsOf(strings, spots, flat), [strings, spots, flat]);
  // On another step's map only what stands on its own feet takes room; the walls are lines there.
  const cases = useMemo(() => (flat && !here ? onFeet(drawn) : drawn), [drawn, flat, here]);
  return (
    <group name="wiring">
      <StudioWiringCases drawn={cases} {...{ flat, palette }} />
      {here ? (
        <>
          <Tints {...{ drawn, faces, palette }} />
          {look === 'wiring' ? (
            <WiringLines
              lines={lines}
              wide={STRING_PX.under}
              opacity={UNDER_OPACITY.string}
              order={LINE_ORDER.under}
              colour={palette['scene-wire-under']}
            />
          ) : null}
          <WiringLines {...{ lines, opacity: 1, wide: STRING_PX.line, order: LINE_ORDER.line }} />
          <Arrows points={arrows} colour={palette['scene-mark']} />
          <Cables {...{ drawn, flat, palette }} />
          {flash === null || still ? null : (
            <Flash key={flash.id} {...{ flash, faces }} colour={palette['scene-mark']} />
          )}
          {walls === null || flat ? null : <Walls {...{ walls, palette }} />}
        </>
      ) : null}
    </group>
  );
});

const NONE: readonly PanelRowShown[] = [];

const onFeet = ({ boxes, things, look }: WiringDrawn) => ({
  boxes: boxes.filter(({ pose }) => pose.stands),
  things: things.filter(({ pose }) => pose.stands),
  homes: [],
  look,
});
