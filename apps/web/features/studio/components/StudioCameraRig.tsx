'use client';
import type { ModelView, StudioView } from '@raylinea/domain';
import { CameraControls } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import type CameraControlsImpl from 'camera-controls';
import { memo, useCallback, useEffect, useRef } from 'react';
import { type PerspectiveCamera, Vector3 } from 'three';
import { useCameraFraming } from '../hooks/use-camera-framing';
import { useGrip, useHandOnMap } from '../hooks/use-camera-grip';
import { useCameraHands } from '../hooks/use-camera-hands';
import { useFrameKept, useFrameOn } from '../hooks/use-frame-on';
import { useGlidingMiddle, useLookHeight } from '../hooks/use-gliding-middle';
import { useLimitRoom, useViewLeft } from '../hooks/use-own-view';
import { useRigFrame } from '../hooks/use-rig-frame';
import { useStudioWheel } from '../hooks/use-studio-wheel';
import { useSunView } from '../hooks/use-sun-view';
import { useViewMeeting } from '../hooks/use-view-meeting';
import { driveOf } from './camera-drive';
import { type CameraEnd, cameraEnd, fadeIfMovedFrom, inFlight } from './camera-fade';
import { outOfHouse } from './camera-floor';
import type { FrameTo } from './camera-framing';
import { firstViewDistance } from './camera-limits';
import { rigView } from './camera-moves';
import {
  aimOf,
  bindHands,
  closeDistance,
  fitDistance,
  fitMiddle,
  fitSpread,
  fitSpreadLeast,
  poseOf,
  poseTaken,
  type SunFrame,
  sunViewIn,
} from './camera-poses';
import type { CameraRigProps } from './camera-rig-props';
import { SceneLens } from './scene-lens';
import { sceneVectorAt } from './scene-point';

export type { StudioDrive } from './camera-drive';
export type { ClearGround } from './camera-limits';
export type { SunFrame } from './camera-poses';
// A view of the Structure step's steel takes the camera over while it stands.
export { StudioSteelCameraSwap } from './StudioSteelCameras';

/** How long the camera takes to fly to a new view, in seconds. */
const FLY_SECONDS = 0.25;

/** Where the camera looks from for a view, framing the ground around the pin in the room left free. */
export const StudioCameraRig = memo(function StudioCameraRig({
  view,
  free,
  still,
  heldView,
  clear,
  sharpness,
  room,
  drive,
  onTurn,
  onZoomEnds,
  fit,
  asked,
  ownView,
  pointing,
  lidar,
  sun,
}: CameraRigProps) {
  const controls = useRef<CameraControlsImpl>(null);
  const { metresPerPixel, openingClear } = sharpness;
  const square = openingClear !== null;
  const camera = useThree((three) => three.camera) as PerspectiveCamera;
  const size = useThree((three) => three.size);
  const invalidate = useThree((three) => three.invalidate);
  const scene = useThree((three) => three.scene);
  const gl = useThree((three) => three.gl);
  const map = gl.domElement;

  // The picture holds the camera (`camera-framing.ts`); a resize resets its limits.
  const { west, east, south, north } = clear ?? { west: 0, east: 0, south: 0, north: 0 };
  const held = clear !== null;
  const box = held ? { west, east, south, north } : null;
  // Past the Roof step the camera comes nearer than the picture's sharpness; the Structure step to a bar of steel.
  const own = { near: fit?.near === true, steel: fit?.steel === true };
  const inputs = { clear: box, metresPerPixel, size, still, view, lidar, square, ...own };
  const framing = useCameraFraming(inputs);
  useLimitRoom(framing, free, ownView);
  const { width, height } = size;
  const { top: barTop, bottom: barBottom } = free;
  // biome-ignore lint/correctness/useExhaustiveDependencies: these are what the limits are worked from
  useEffect(() => {
    const rig = controls.current;
    if (rig === null) return;
    framing.reset(rig);
    invalidate();
  }, [held, west, east, south, north, metresPerPixel, width, height, still, barTop, barBottom]);

  // The loupe's own small picture on the graphics chip, kept between its draws.
  const lens = useRef(new SceneLens()).current;
  useEffect(() => () => lens.dispose(), [lens]);

  const flat = view === 'top';
  const grip = useGrip(() => {
    const rig = controls.current;
    return rig === null ? null : { rig, camera, map, framing, pointing, flat, still };
  });
  const riding = useRef<(() => void) | null>(null);
  const flying = () =>
    riding.current !== null || (controls.current !== null && inFlight(controls.current));
  /** A zoom or an arrow key moves the view on from where a ride ends, as from any other flight. */
  const moved = useCallback(() => {
    riding.current?.();
    ownView.taken();
  }, [ownView]);
  useViewLeft(controls, view, ownView, { grip, riding });
  framing.pinned = () => grip.pinned;
  framing.own = ownView.now;
  useHandOnMap(grip, controls, map, ownView);
  useRigFrame(controls, { grip, framing }, { box, room }, { onTurn, onZoomEnds });

  const middle = useGlidingMiddle(
    camera,
    size,
    free,
    { still, held: heldView, view, flying },
    invalidate,
  );
  // A view is flown to when it is picked (faded with Reduce Motion), set at once the first time,
  // and fitted once more as the bars and the picture arrive while the person has not moved it; a
  // resize keeps where the person turned the camera.
  const load = {
    view,
    measured: free.top > 0 || free.bottom > 0,
    pictured: metresPerPixel !== null,
  };
  const returned = useRef(false);
  const posed = useViewMeeting(controls, load, ownView, (rig, meeting) => {
    bindHands(rig, view === 'top');
    // The leg plan's or the walk's camera stood in this one's place: the view comes back as it was.
    const left = meeting === 'set' ? ownView.back(view) : null;
    returned.current = left !== null;
    if (left !== null) return viewTo(rig, left, false);
    ownView.posed();
    poseFor(view, meeting === 'fly' && !still, meeting === 'fly');
  });
  useStudioWheel(controls, map, grip, invalidate, moved);
  useCameraHands(controls, map, flat);

  useFrameKept(asked.kept, controls, { grip, riding }, (back) => {
    if (controls.current !== null) viewTo(controls.current, back, !still, back.distance);
  });
  const { ahead, settle, stop } = middle;
  useEffect(() => ownView.onHand(stop));
  const { letGo } = grip;
  const moves = { ahead, settle, riding, letGo };
  const frameView = { camera, size, free, still, invalidate, ownView, ...moves };
  const poseInRoom = useFrameOn(asked, controls, frameView, returned, (move) =>
    poseFor(view, move, true, false),
  );
  useLookHeight(controls, posed, framing, aimOf(fit), asked, still, invalidate);

  // LiDAR's limits are the scan's whole ground, the top view's the whole square: worked afresh either
  // way. LiDAR's tilt is every 3D view's, so the view stays as it was left.
  // biome-ignore lint/correctness/useExhaustiveDependencies: LiDAR, the view, the square or the Objects step changing changes them
  useEffect(() => {
    const rig = controls.current;
    if (rig === null || posed.current === null) return;
    framing.reset(rig);
    invalidate();
  }, [lidar, view, square, own.near, own.steel]);

  // The time strip opened out of the top view frames the day's path; closed, the person has the
  // view they had before it — or, where they moved the sun's view, that one.
  const sunShown = sun !== null && view !== 'top';
  useSunView(
    () => {
      riding.current?.();
      return controls.current === null ? null : rigView(controls.current, grip.pinned);
    },
    ownView,
    posed,
    sunShown,
    () => sun && poseSun(sun, !still),
    (to) => {
      const rig = controls.current;
      if (rig === null || to === null) return poseFor(view, !still);
      // The limit the sun's frame widened is let go: the view comes in to where the picture holds it.
      viewTo(rig, to, !still);
    },
  );

  /** The camera where a view stood, flown to or set at once. */
  const viewTo = (
    rig: CameraControlsImpl,
    { target, distance: going, tilt, turn }: ModelView,
    move: boolean,
    distance = roofsFrame(),
  ) => {
    const at = sceneVectorAt(target.east, target.north, target.up);
    flyTo(rig, { distance, going, at, tilt, turn, move, fade: true });
  };

  const fadeIfMoved = (rig: CameraControlsImpl, before: CameraEnd) =>
    still && fadeIfMovedFrom(map, rig, before);

  /** The farthest the camera must be able to stand: every roof whole in view; 0 before a roof. */
  const roofsFrame = (of = fit) => (of === null ? 0 : fitDistance(size, free, fitSpreadLeast(of)));
  /**
   * The view framed round the roofs, or the pin before one, flown to or set at once; `turn`: at the
   * view's own pose, else turned and tilted as the person left it.
   */
  const poseFor = (to: StudioView, move: boolean, fade = true, turn = true, of = fit) => {
    const rig = controls.current;
    if (rig === null) return;
    // The roofs framed with room round them; before a roof, the picture at its own sharpness.
    const framed = roofsFrame(of);
    const pose = poseOf(to, { size, free }, of);
    const { tilt, turn: turns } = poseTaken(to, pose, of, turn, framing.tiltOf(rig));
    const turned = turns ?? framing.turnOf(rig);
    const distance =
      of === null
        ? firstViewDistance(sharpness, size, free, pose.tilt, fitDistance(size, free))
        : of.close === true
          ? closeDistance({ size, free }, of, turned, tilt)
          : fitDistance(size, free, fitSpread(of));
    const middle = fitMiddle(of);
    // The picture fills the view where it can, but the camera may always stand far enough to
    // show every roof whole (`framed`): a site's roofs can lie wider than the picture's sharp
    // ground. A limit the sun's path widened is let go here.
    flyTo(rig, {
      // Corners fitted one by one can ask for more than the box round them: the limit gives way to them.
      distance: of?.tops === undefined ? framed : Math.max(framed, distance),
      going: distance,
      at: new Vector3(middle.east, aimOf(of), -middle.north),
      tilt,
      turn: turns,
      move,
      fade,
    });
  };

  /** Flies the camera to a frame (`camera-framing.ts`), faded with Reduce Motion. */
  const flyTo = (rig: CameraControlsImpl, to: FrameTo & { readonly fade: boolean }) => {
    // A move that still rides would carry the view back to its own end.
    riding.current?.();
    const before = cameraEnd(rig);
    grip.letGo();
    framing.free = free;
    framing.flyTo(rig, flat ? to : outOfHouse(to, rig, pointing));
    if (to.fade) fadeIfMoved(rig, before);
    invalidate();
  };

  /** The sun's view: the roofs framed first, the day's path arching over them in the sky. */
  const poseSun = (frame: SunFrame, move: boolean) => {
    const rig = controls.current;
    if (rig === null) return;
    const { at, distance, tilt, turn } = sunViewIn(frame, size, free, box);
    const look = new Vector3(at.east, at.upM, -at.north);
    flyTo(rig, { distance, going: distance, at: look, tilt, turn, move, fade: true });
  };

  // The page's own controls: each moves the camera as a gesture would, inside the same limits.
  useEffect(() => {
    drive.current = driveOf({
      flat: view === 'top',
      rig: () => controls.current,
      grip,
      camera,
      map,
      size,
      still,
      invalidate,
      fadeIfMoved,
      touched: moved,
      flying,
      // The camera holds still while a finger aims a corner.
      hold: (holding) => {
        if (controls.current !== null) controls.current.enabled = !holding;
      },
      // Every roof as the view opened them: the view is nobody's own again.
      whole: () => {
        // The leg plan's and the walk's cameras keep theirs, and the view to come back to.
        if (controls.current === null) return;
        ownView.posed();
        // A sheet holds the view's middle still: it is laid for the room over the sheet first.
        poseInRoom((move) => poseFor(view, move, true, true, asked.house));
      },
      drawRound: (square, into) => lens.draw(gl, scene, camera, size, square, into),
    });
  });

  return <CameraControls ref={controls} makeDefault smoothTime={still ? 0 : FLY_SECONDS} />;
});
