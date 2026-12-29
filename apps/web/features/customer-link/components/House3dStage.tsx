'use client';
import type { SceneLightView } from '@raylinea/data/react';
import { type House3dFacts, VIEW_TILT_3D, VIEW_TILT_MAX } from '@raylinea/domain';
import { theme } from '@raylinea/theme';
import { useReducedMotion } from '@raylinea/ui';
import { CameraControls } from '@react-three/drei';
import { addAfterEffect, Canvas, useThree } from '@react-three/fiber';
import CameraControlsImpl from 'camera-controls';
import { type RefObject, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Color, DoubleSide, FrontSide, MathUtils, type PerspectiveCamera } from 'three';
import { skyMapOf, skyOnModels } from '../../../lib/scene/calm-sky';
import { edgeFadeM, fadedAtEdge, fadeKeyOf } from '../../../lib/scene/edge-fade';
import {
  PictureShadeMaterial,
  SHADE_DRAWN,
  shadedTurnedAway,
} from '../../../lib/scene/PictureShadeMaterial';
import { SceneSunLight } from '../../../lib/scene/SceneSunLight';
import { castDepthOf, softenSunShadows } from '../../../lib/scene/sun-shadow-filter';
import { dress, type House3dModel } from './house-3d-model';

/** It is drawn by day whatever the page's own colours are: a house under a real sun. */
const PALETTE = theme.palettes.light;
const SHADOW_MAP_PX = 2048;
const MAX_PIXEL_RATIO = 2;
const FIELD_OF_VIEW = 30;
const { DEG2RAD } = MathUtils;

/** Room round the house, as a share of it. */
const ROOM = 1.06;
/** How near and how far the customer may go: never into the house, and never so far that its ground is a small square. */
const NEAREST = 1.3;
const FARTHEST = 1.6;
/** Past the house there is still ground to draw, in metres. */
const SEEN_PAST_HOUSE_M = 200;
const SMOOTH_SECONDS = 0.25;
const DRAG_SECONDS = 0.08;

const {
  NONE: NOTHING,
  ROTATE: TURNS,
  DOLLY: NEARER,
  TOUCH_ROTATE: TURNS_BY_TOUCH,
  TOUCH_DOLLY: NEARER_BY_TOUCH,
} = CameraControlsImpl.ACTION;

/** One press of a key turns it this far, or brings it nearer by this share. */
const KEY_TURN_DEG = 15;
const KEY_TILT_DEG = 10;
const KEY_NEARER = 0.15;
type Move = (rig: CameraControlsImpl, smooth: boolean) => void;
const turned =
  (round: number, down: number): Move =>
  (rig, smooth) =>
    void rig.rotate(round, down, smooth);
const nearer =
  (share: number): Move =>
  (rig, smooth) =>
    void rig.dolly(rig.distance * share, smooth);
const KEYS: Readonly<Record<string, Move | undefined>> = {
  ArrowLeft: turned(-KEY_TURN_DEG * DEG2RAD, 0),
  ArrowRight: turned(KEY_TURN_DEG * DEG2RAD, 0),
  ArrowUp: turned(0, -KEY_TILT_DEG * DEG2RAD),
  ArrowDown: turned(0, KEY_TILT_DEG * DEG2RAD),
  '+': nearer(KEY_NEARER),
  '=': nearer(KEY_NEARER),
  '-': nearer(-KEY_NEARER),
};

/** A film of shade over the ground lies this far off it. */
const FILM_LIFT_M = 0.03;
/** The line of three.js's basic material that draws it. */
const PICTURE_DRAWN = '#include <opaque_fragment>';
const turnedAwayKey = () => 'shade-turned-away';

/** The ground with its picture and the shade on it, both gone at its edge. */
function Ground({ ground, picture }: Pick<House3dModel, 'ground' | 'picture'>) {
  const { key, drawn, shade } = useMemo(() => {
    const { west, south, east, north } = ground.box;
    const box = {
      west: west + edgeFadeM,
      south: south + edgeFadeM,
      east: east - edgeFadeM,
      north: north - edgeFadeM,
    };
    return {
      key: fadeKeyOf(box),
      drawn: fadedAtEdge(box, PICTURE_DRAWN),
      shade: fadedAtEdge(box, SHADE_DRAWN),
    };
  }, [ground]);
  return (
    <>
      <mesh geometry={ground.shape}>
        <meshBasicMaterial
          map={picture}
          toneMapped={false}
          transparent
          onBeforeCompile={drawn}
          customProgramCacheKey={() => `house-ground:${key}`}
        />
      </mesh>
      <mesh geometry={ground.shape} position-y={FILM_LIFT_M} receiveShadow>
        <PictureShadeMaterial
          depthWrite={false}
          onBeforeCompile={shade}
          customProgramCacheKey={() => `house-ground-shade:${key}`}
        />
      </mesh>
    </>
  );
}

/** A roof's top that shows the picture of the ground, with its shade as a film on it. */
function Tops({ tops, picture }: Pick<House3dModel, 'tops' | 'picture'>) {
  const depth = useMemo(() => castDepthOf(), []);
  return tops.map((shape) => (
    <group key={shape.uuid}>
      <mesh geometry={shape} customDepthMaterial={depth} castShadow>
        <meshBasicMaterial map={picture} toneMapped={false} shadowSide={DoubleSide} />
      </mesh>
      <mesh geometry={shape} receiveShadow>
        <PictureShadeMaterial
          side={FrontSide}
          depthWrite={false}
          polygonOffset
          polygonOffsetUnits={-1}
          onBeforeCompile={shadedTurnedAway}
          customProgramCacheKey={turnedAwayKey}
        />
      </mesh>
    </group>
  ));
}

/** The house and what stands on it and round it. */
function Solids({ model, light }: { model: House3dModel; light: SceneLightView }) {
  const gl = useThree((three) => three.gl);
  const mirrors = useMemo(
    () => dress(model, { palette: PALETTE, sky: skyMapOf(gl, PALETTE).texture }),
    [model, gl],
  );
  useLayoutEffect(() => {
    for (const paint of mirrors) paint.envMapIntensity = skyOnModels * light.sky;
  }, [mirrors, light]);
  return <primitive object={model.house} />;
}

/** How far the eye stands to see the whole house in the room over the card. */
function stoodOff(
  { reachM }: House3dFacts,
  { width, height }: { readonly width: number; readonly height: number },
  foot: number,
): number {
  const up = Math.tan((FIELD_OF_VIEW / 2) * DEG2RAD);
  const free = Math.max(1, height - foot);
  const narrower = Math.atan((up * Math.min(free, width)) / height);
  return (reachM * ROOM) / Math.sin(narrower);
}

/** The customer's hand on the house: it turns and comes nearer, and stays in the middle. */
function Hand({
  facts,
  foot,
  stage,
}: Pick<House3dStageProps, 'foot' | 'stage'> & { facts: House3dFacts }) {
  const hand = useRef<CameraControlsImpl>(null);
  const still = useReducedMotion();
  const camera = useThree((three) => three.camera) as PerspectiveCamera;
  const size = useThree((three) => three.size);
  const invalidate = useThree((three) => three.invalidate);
  const { turn, middle } = facts;
  // Once, before the first picture: from then on it stands where the customer turned it to.
  useLayoutEffect(() => {
    const rig = hand.current;
    if (rig === null) return;
    rig.mouseButtons = { left: TURNS, middle: NOTHING, right: NOTHING, wheel: NEARER };
    rig.touches = { one: TURNS_BY_TOUCH, two: NEARER_BY_TOUCH, three: NOTHING };
    rig.maxPolarAngle = VIEW_TILT_MAX;
    void rig.setTarget(middle.east, middle.up, -middle.north, false);
    void rig.rotateTo(turn, VIEW_TILT_3D, false);
  }, [turn, middle]);
  // The house stays whole as the window or the card changes.
  useLayoutEffect(() => {
    const rig = hand.current;
    if (rig === null) return;
    const { width, height } = size;
    const off = stoodOff(facts, size, foot);
    camera.near = facts.reachM * (NEAREST - 1);
    camera.far = off * FARTHEST * 2 + SEEN_PAST_HOUSE_M;
    camera.setViewOffset(width, height, 0, foot / 2, width, height);
    rig.minDistance = facts.reachM * NEAREST;
    rig.maxDistance = off * FARTHEST;
    void rig.dollyTo(off, false);
  }, [camera, size, foot, facts]);
  useEffect(() => {
    const at = stage.current;
    const pressed = (event: KeyboardEvent) => {
      const move = hand.current === null ? undefined : KEYS[event.key];
      if (hand.current === null || move === undefined) return;
      event.preventDefault();
      move(hand.current, !still);
      // A move with no way between says nothing of itself: its picture is asked for here.
      invalidate();
    };
    at?.addEventListener('keydown', pressed);
    return () => at?.removeEventListener('keydown', pressed);
  }, [stage, still, invalidate]);
  return (
    <CameraControls
      ref={hand}
      smoothTime={still ? 0 : SMOOTH_SECONDS}
      draggingSmoothTime={still ? 0 : DRAG_SECONDS}
    />
  );
}

/** Says when the first picture stands, and when the device takes the graphics back. */
function Told({ onDrawn, onLost }: Pick<House3dStageProps, 'onDrawn' | 'onLost'>) {
  const gl = useThree((three) => three.gl);
  const canvas = gl.domElement;
  useEffect(() => {
    const before = gl.info.render.frame;
    const off = addAfterEffect(() => {
      if (gl.info.render.frame === before) return;
      off();
      onDrawn();
    });
    return off;
  }, [gl, onDrawn]);
  useEffect(() => {
    canvas.addEventListener('webglcontextlost', onLost);
    return () => canvas.removeEventListener('webglcontextlost', onLost);
  }, [canvas, onLost]);
  return null;
}

export interface House3dStageProps {
  readonly model: House3dModel;
  readonly light: SceneLightView;
  /** The room that the card takes at the foot, in CSS pixels: the house stands over it. */
  readonly foot: number;
  /** What holds the keyboard's focus for it. */
  readonly stage: RefObject<HTMLElement | null>;
  readonly onDrawn: () => void;
  readonly onLost: () => void;
}

/** The customer's house as they turn it, under the sun of the hour that they pick. */
export function House3dStage({ model, light, foot, stage, onDrawn, onLost }: House3dStageProps) {
  const { box } = model.ground;
  const room = useMemo(
    () => ({
      east: (box.west + box.east) / 2,
      north: (box.south + box.north) / 2,
      halfM: (box.east - box.west) / 2,
    }),
    [box],
  );
  const skyColour = useMemo(() => new Color(PALETTE['scene-sky']), []);
  return (
    <Canvas
      frameloop="demand"
      shadows="basic"
      dpr={[1, MAX_PIXEL_RATIO]}
      camera={{ fov: FIELD_OF_VIEW }}
      onCreated={softenSunShadows}
    >
      <SceneSunLight
        light={light}
        palette={PALETTE}
        shadowMapPx={SHADOW_MAP_PX}
        room={room}
        way={model.facts.way}
        shows
        seen={null}
        skyColour={skyColour}
      />
      <Ground ground={model.ground} picture={model.picture} />
      <Tops tops={model.tops} picture={model.picture} />
      <Solids model={model} light={light} />
      <Hand facts={model.facts} foot={foot} stage={stage} />
      <Told onDrawn={onDrawn} onLost={onLost} />
    </Canvas>
  );
}
