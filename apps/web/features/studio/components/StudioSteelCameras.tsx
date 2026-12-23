'use client';
import { type SteelCamera, type SteelPoint, steelWalkTo } from '@raylinea/data/react';
import type { GroundPoint } from '@raylinea/domain';
import { CameraControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import CameraControlsImpl from 'camera-controls';
import { type ReactNode, type RefObject, useEffect, useInsertionEffect, useRef } from 'react';
import { MathUtils, type PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from 'three';
import type { ChromeRoom } from '../hooks/use-chrome-room';
import type { StudioDrive } from './camera-drive';
import { fieldOfView } from './camera-limits';
import { sceneVectorAt } from './scene-point';
import type { SteelInScene } from './steel-in-scene';

/**
 * The cameras the Structure step's views take over from the studio's own: straight down
 * on a table for the leg plan (`P04`), and the eye under the panels for the walk (`P07`). Each stands
 * in the studio rig's place while its view is open; × Back gives the studio its own camera again.
 */

const { ACTION } = CameraControlsImpl;
const RADIANS = MathUtils.DEG2RAD;
/** How long a move to a new place takes, in seconds. */
const FLY_SECONDS = 0.35;
/** A press that moves less than this and lets go this soon is a tap, not a drag. */
const TAP_PX = 6;
const TAP_MS = 450;
/** Straight down, all but: the turn stays the camera's own. */
const DOWN_TILT = 1e-3;
/** The camera starts this far off straight down, so the library reads its turn from it. */
const DOWN_START_OFF_M = 1e-3;
/** The leg plan frames its table with this much room round it, and the lengths off the wall. */
const DOWN_ROOM = 1.25;
const DOWN_OFF_M = 2;
/** How near and far the leg plan's camera may come, m. */
const DOWN_NEAREST_M = 1;
const DOWN_FARTHEST_M = 600;
/** An arrow key moves the plan by this share of the camera's height. */
const ARROW_SHARE = 0.15;
/** The walk's eye stands this close behind what it looks at: the camera turns about itself. */
const EYE_M = 1e-3;
/** A drag turns the walk's look this fast, the other way round to the studio's: a head turns. */
const WALK_TURN_SPEED = -0.3;
/** The walk sees as a person does, wider than the studio's narrow lens. */
const WALK_FIELD_DEG = 62;
/** The walk's look stays off straight up and straight down. */
const WALK_TILT_EDGE = 0.2;
const WALK_NEAR_M = 0.05;
/** Zoom in and out by this much a press, as the studio's own buttons do. */
const ZOOM_STEP = 1.6;

const sceneOf = (p: SteelPoint) => sceneVectorAt(p.east, p.north, p.upM);

/** Taps on the canvas: a press that hardly moved, let go soon. */
function useTaps(map: HTMLElement, onTap: (clientX: number, clientY: number) => void) {
  const latest = useRef(onTap);
  useInsertionEffect(() => {
    latest.current = onTap;
  });
  useEffect(() => {
    let down: { x: number; y: number; at: number } | null = null;
    const press = (event: PointerEvent) => {
      down = event.isPrimary ? { x: event.clientX, y: event.clientY, at: event.timeStamp } : null;
    };
    const release = (event: PointerEvent) => {
      const was = down;
      down = null;
      if (was === null || !event.isPrimary) return;
      const moved = Math.hypot(event.clientX - was.x, event.clientY - was.y);
      if (moved < TAP_PX && event.timeStamp - was.at < TAP_MS)
        latest.current(event.clientX, event.clientY);
    };
    map.addEventListener('pointerdown', press);
    map.addEventListener('pointerup', release);
    return () => {
      map.removeEventListener('pointerdown', press);
      map.removeEventListener('pointerup', release);
    };
  }, [map]);
}

/** Where a point of the page falls on the level `upM` over the ground; `null` past the horizon. */
function useGroundAt() {
  const camera = useThree((three) => three.camera);
  const map = useThree((three) => three.gl.domElement);
  const caster = useRef(new Raycaster()).current;
  const level = useRef(new Plane(new Vector3(0, 1, 0), 0)).current;
  return (clientX: number, clientY: number, upM: number): GroundPoint | null => {
    const box = map.getBoundingClientRect();
    const pointer = new Vector2(
      ((clientX - box.left) / box.width) * 2 - 1,
      -((clientY - box.top) / box.height) * 2 + 1,
    );
    caster.setFromCamera(pointer, camera);
    level.constant = -upM;
    const hit = caster.ray.intersectPlane(level, new Vector3());
    return hit === null ? null : { east: hit.x, north: -hit.z };
  };
}

/** Tells the compass the view's turn as it changes. */
function useTurnTold(
  controls: RefObject<CameraControlsImpl | null>,
  onTurn: (turn: number) => void,
) {
  const told = useRef<number | null>(null);
  useFrame(() => {
    const rig = controls.current;
    if (rig === null || told.current === rig.azimuthAngle) return;
    told.current = rig.azimuthAngle;
    onTurn(rig.azimuthAngle);
  });
}

/** The page's own zoom buttons and arrow keys move the leg plan's camera while it stands. */
function useDownDrive(
  drive: RefObject<StudioDrive | null>,
  controls: RefObject<CameraControlsImpl | null>,
  still: boolean,
  groundAt: ReturnType<typeof useGroundAt>,
) {
  useEffect(() => {
    const was = drive.current;
    if (was === null) return;
    const rig = () => controls.current;
    const zoomBy = (factor: number) =>
      void rig()?.dolly((rig()?.distance ?? 0) * (1 - factor), !still);
    drive.current = {
      ...was,
      flat: false,
      zoomIn: () => zoomBy(1 / ZOOM_STEP),
      zoomOut: () => zoomBy(ZOOM_STEP),
      nudge: (east, north) => {
        const step = (rig()?.distance ?? 0) * ARROW_SHARE;
        // The library's `truck` takes y as screen-down: north is its negative.
        void rig()?.truck(east * step, -north * step, !still);
      },
      groundAt,
    };
    return () => {
      drive.current = was;
    };
  });
}

/** The leg plan's camera: straight down on its table, its rows across the screen; a drag moves, a pinch zooms. */
function DownRig({
  camera: down,
  free,
  still,
  drive,
  onTurn,
  onTap,
}: {
  camera: Extract<SteelCamera, { kind: 'down' }>;
  free: ChromeRoom;
  still: boolean;
  drive: RefObject<StudioDrive | null>;
  onTurn: (turn: number) => void;
  onTap: (at: GroundPoint) => void;
}) {
  const controls = useRef<CameraControlsImpl>(null);
  const size = useThree((three) => three.size);
  const map = useThree((three) => three.gl.domElement);
  const groundAt = useGroundAt();
  const { middle, alongM, acrossM, turn } = down;
  const { east, north, upM } = middle;
  const { width, height } = size;
  // Keyed on numbers: a tap that remakes the same table's facts never flies the view back.
  useEffect(() => {
    const rig = controls.current;
    if (rig === null) return;
    rig.mouseButtons.left = ACTION.TRUCK;
    rig.mouseButtons.right = ACTION.TRUCK;
    rig.mouseButtons.wheel = ACTION.DOLLY;
    rig.touches.one = ACTION.TOUCH_TRUCK;
    rig.touches.two = ACTION.TOUCH_DOLLY_TRUCK;
    rig.touches.three = ACTION.TOUCH_TRUCK;
    rig.minPolarAngle = DOWN_TILT;
    rig.maxPolarAngle = DOWN_TILT;
    rig.azimuthRotateSpeed = 0;
    rig.minDistance = DOWN_NEAREST_M;
    rig.maxDistance = DOWN_FARTHEST_M;
    // The table and the lengths off its wall fit the room between the bars, its rows across.
    const field = Math.tan((fieldOfView() / 2) * RADIANS);
    const freeHeight = Math.max(1, height - free.top - free.bottom);
    const across = (acrossM + DOWN_OFF_M * 2) * DOWN_ROOM;
    const along = (alongM + DOWN_OFF_M) * DOWN_ROOM;
    const distance = Math.max(
      across / 2 / field / (freeHeight / height),
      along / 2 / field / (width / height),
    );
    // The room between the bars is off the screen's middle: the table stands in its middle.
    const shift = ((free.bottom - free.top) / height) * distance * field;
    const at = sceneOf({ east, north, upM });
    at.x += Math.sin(turn) * shift;
    at.z += Math.cos(turn) * shift;
    void rig.setLookAt(at.x, at.y + distance, at.z + DOWN_START_OFF_M, at.x, at.y, at.z, false);
    void rig.rotateTo(turn, DOWN_TILT, !still);
  }, [east, north, upM, alongM, acrossM, turn, free.top, free.bottom, width, height, still]);
  useTurnTold(controls, onTurn);
  useTaps(map, (x, y) => {
    const at = groundAt(x, y, middle.upM);
    if (at !== null) onTap(at);
  });
  useDownDrive(drive, controls, still, groundAt);
  return <CameraControls ref={controls} makeDefault smoothTime={still ? 0 : FLY_SECONDS} />;
}

/** A person's lens while the walk stands, near enough to stand by a leg; the studio's comes back after. */
function usePersonLens(camera: PerspectiveCamera) {
  useEffect(() => {
    const was = { fov: camera.fov, near: camera.near };
    camera.fov = WALK_FIELD_DEG;
    camera.near = WALK_NEAR_M;
    camera.updateProjectionMatrix();
    return () => {
      camera.fov = was.fov;
      camera.near = was.near;
      camera.updateProjectionMatrix();
    };
  }, [camera]);
}

/** The walk's camera: the eye over the floor, turned by a drag; a tap on the floor walks there, not past a wall. */
function WalkRig({
  camera: walk,
  still,
  onTurn,
}: {
  camera: Extract<SteelCamera, { kind: 'walk' }>;
  still: boolean;
  onTurn: (turn: number) => void;
}) {
  const controls = useRef<CameraControlsImpl>(null);
  const camera = useThree((three) => three.camera) as PerspectiveCamera;
  const map = useThree((three) => three.gl.domElement);
  const groundAt = useGroundAt();
  const standing = useRef<SteelPoint>(walk.eye);
  usePersonLens(camera);
  // The eye is laid once, as the walk opens: *Raise this row* remakes the walk's facts, and the eye stays
  // where the person walked it.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the walk's own start, read as it opens
  useEffect(() => {
    const rig = controls.current;
    if (rig === null) return;
    rig.mouseButtons.left = ACTION.ROTATE;
    rig.mouseButtons.right = ACTION.NONE;
    rig.mouseButtons.middle = ACTION.NONE;
    rig.mouseButtons.wheel = ACTION.NONE;
    rig.touches.one = ACTION.TOUCH_ROTATE;
    rig.touches.two = ACTION.NONE;
    rig.touches.three = ACTION.NONE;
    rig.azimuthRotateSpeed = WALK_TURN_SPEED;
    rig.polarRotateSpeed = WALK_TURN_SPEED;
    rig.minPolarAngle = WALK_TILT_EDGE;
    rig.maxPolarAngle = Math.PI - WALK_TILT_EDGE;
    rig.minDistance = EYE_M;
    rig.maxDistance = EYE_M;
    const eye = sceneOf(walk.eye);
    const look = sceneOf(walk.look).sub(eye).normalize().multiplyScalar(EYE_M).add(eye);
    void rig.setLookAt(eye.x, eye.y, eye.z, look.x, look.y, look.z, false);
    standing.current = walk.eye;
  }, []);
  useTurnTold(controls, onTurn);
  useTaps(map, (x, y) => {
    const rig = controls.current;
    const from = standing.current;
    const to = groundAt(x, y, from.upM - walk.eyeM);
    const landed = rig === null || to === null ? null : steelWalkTo(walk.floors, from, to);
    if (rig === null || landed === null) return;
    standing.current = { ...landed.at, upM: landed.upM + walk.eyeM };
    const eye = sceneOf(standing.current);
    void rig.moveTo(eye.x, eye.y, eye.z, !still);
  });
  return <CameraControls ref={controls} makeDefault smoothTime={still ? 0 : FLY_SECONDS} />;
}

/**
 * The camera while a view of the steel stands: the leg plan's or the walk's, in the studio rig's place;
 * with none, the studio's own (`children`).
 */
export function StudioSteelCameraSwap({
  views,
  free,
  still,
  drive,
  onTurn,
  children,
}: {
  /** The view of the steel that stands, and where a tap on the roof goes in the leg plan. */
  views: Pick<SteelInScene, 'view' | 'onPlanTap'>;
  free: ChromeRoom;
  still: boolean;
  drive: RefObject<StudioDrive | null>;
  onTurn: (turn: number) => void;
  children: ReactNode;
}) {
  const camera = views.view?.camera ?? null;
  const onTap = views.onPlanTap;
  if (camera === null) return children;
  return camera.kind === 'down' ? (
    <DownRig {...{ camera, free, still, drive, onTurn, onTap }} />
  ) : (
    <WalkRig {...{ camera, still, onTurn }} />
  );
}
