'use client';
import type { ModelView } from '@raylinea/domain';
// biome-ignore lint/plugin: the web's three.js camera alone answers its own asks; the phone opens the studio in its web view
import { cameraAnswer } from '@raylinea/domain';
import { theme } from '@raylinea/theme';
import type CameraControlsImpl from 'camera-controls';
import { type RefObject, useEffect, useRef } from 'react';
import { type Camera, Spherical, Vector3 } from 'three';
import { shortWay } from '../components/camera-framing';
import type { CameraGrip } from '../components/camera-grip';
import { rigView } from '../components/camera-moves';
import {
  type CameraFrame,
  type FrameKept,
  type MiddleShift,
  type Reveal,
  type Riding,
  revealShift,
  type Size,
  shiftOver,
} from '../components/camera-reveal';
import { eased } from '../components/StudioRoofMotion';
import type { OwnView } from './use-own-view';

/** The view's middle still glides (`useGlidingMiddle`): a camera move asked now rides with it. */
const glides = (ahead: MiddleShift): boolean => ahead.across !== 0 || ahead.down !== 0;

/**
 * The camera carried on the curve and in the time the view's middle glides (`useGlidingMiddle`), so a
 * move asked as a sheet slides in and the glide are one move: the rig's own quicker ease ran ahead of
 * the glide, and the roof dropped, then glided back. `place` puts the camera `s` of the way there. A
 * hand on the map stops it where it is. Left for another move (`riding`), the rig is bound for the ride's
 * end (`goOn`), so a tilt or a turn the next move keeps is never one half way there.
 */
function rideWithGlide(
  place: (s: number) => void,
  goOn: () => void,
  { ownView, invalidate, riding }: Pick<FrameView, 'ownView' | 'invalidate' | 'riding'>,
): void {
  const start = performance.now();
  const ms = theme.motion.durations.emphasised;
  let frame = 0;
  const stop = () => {
    riding.current = null;
    cancelAnimationFrame(frame);
    quiet();
  };
  const step = (now: number) => {
    const s = eased((now - start) / ms);
    place(s);
    invalidate();
    if (s < 1) frame = requestAnimationFrame(step);
    else stop();
  };
  const quiet = ownView.onHand(stop);
  frame = requestAnimationFrame(step);
  riding.current = () => {
    stop();
    goOn();
  };
}

/**
 * A frame posed as the view's middle glides, ridden with it: `pose` sets the camera where the frame
 * stands at once, and the camera goes there from where it stands now on the glide's curve. A pose's
 * zoom out pulled the roof down under the head while the glide lifted it.
 */
function ridePose(rig: CameraControlsImpl, pose: () => void, view: FrameView): void {
  const [fromAt, fromLook] = [
    rig.getPosition(new Vector3(), false),
    rig.getTarget(new Vector3(), false),
  ];
  pose();
  const [toAt, toLook] = [rig.getPosition(new Vector3()), rig.getTarget(new Vector3())];
  const { radius, phi, theta } = rig.getSpherical(new Spherical());
  const place = (s: number) =>
    void rig.lerpLookAt(
      fromAt.x,
      fromAt.y,
      fromAt.z,
      fromLook.x,
      fromLook.y,
      fromLook.z,
      toAt.x,
      toAt.y,
      toAt.z,
      toLook.x,
      toLook.y,
      toLook.z,
      s,
      false,
    );
  const goOn = () => {
    void rig.dollyTo(radius, true);
    void rig.moveTo(toLook.x, toLook.y, toLook.z, true);
    void rig.rotateTo(shortWay(rig.getSpherical(new Spherical(), false).theta, theta), phi, true);
  };
  place(0);
  rideWithGlide(place, goOn, view);
}

/** What a frame moves the camera with: the view as it stands, and how its middle glides. */
interface FrameView {
  readonly camera: Camera;
  readonly size: Size;
  /** The room round the picture, and the canvas's own size as the same layout measured it. */
  readonly free: {
    readonly top: number;
    readonly bottom: number;
    readonly wide: number;
    readonly high: number;
  };
  readonly still: boolean;
  readonly invalidate: () => void;
  readonly ownView: OwnView;
  /** The person's hold on a point ends: the page moves the camera now. */
  readonly letGo: () => void;
  /** How far the view's middle has still to glide (`useGlidingMiddle`). */
  readonly ahead: () => MiddleShift;
  /** Lays the view's middle for the room as it is now, gliding there: a pose counts on it. */
  readonly settle: () => void;
  /** Left before anything else reads or moves the camera. */
  readonly riding: Riding;
}

/**
 * The camera moved by `shift` from where it looks now — also while it still moves, as the shift was
 * read there —, riding with the glide (`ride`) or by the rig's own ease.
 */
function moveBy(rig: CameraControlsImpl, shift: Vector3, ride: boolean, view: FrameView): void {
  const from = rig.getTarget(new Vector3(), false);
  const at = from.clone().add(shift);
  if (ride) {
    const on = new Vector3();
    const place = (s: number) => {
      on.lerpVectors(from, at, s);
      void rig.moveTo(on.x, on.y, on.z, false);
    };
    rideWithGlide(place, () => void rig.moveTo(at.x, at.y, at.z, true), view);
    return;
  }
  void rig.moveTo(at.x, at.y, at.z, !view.still);
  view.invalidate();
}

/** A frame posed: the middle laid for the room first, then flown to, or ridden with its glide. */
function posed(
  rig: CameraControlsImpl | null,
  view: FrameView,
  pose: (move: boolean) => void,
): void {
  view.settle();
  if (rig !== null && !view.still && glides(view.ahead())) ridePose(rig, () => pose(false), view);
  else pose(!view.still);
}

/** The move that brings a part into the room, where there is one at this zoom (`revealShift`). */
function shiftFor(
  rig: CameraControlsImpl,
  { camera, size, free }: FrameView,
  shown: Reveal,
  ahead: MiddleShift,
  slides: boolean,
): Vector3 | null {
  const least = revealShift(camera, size, free, shown, ahead, slides);
  // What lies behind the camera has no smallest move: the view comes over it at its own zoom.
  return least ?? (slides ? shiftOver(rig, shown) : null);
}

/** What the camera does for an ask, read once as it is answered; `null`: nothing. */
function answerTo(
  { on, kind, reveal, slide }: CameraFrame,
  ownView: OwnView,
  /** The view was just put back as the studio's camera returned. */
  returned: RefObject<boolean>,
): { readonly shown: Reveal | null; readonly slides: boolean } | null {
  if (on === null) return null;
  const before = ownView.wasAnswered(on);
  ownView.answer(on);
  // The view put back as the studio's camera returned stands: the ask was answered before it left.
  if (returned.current && before) return null;
  returned.current = false;
  const answer = cameraAnswer(kind, ownView.now(), before);
  if (answer === 'stay' || (answer === 'slide' && slide === null)) return null;
  if (kind === 'opens') ownView.posed();
  const slides = answer === 'slide';
  return { shown: slides ? slide : reveal, slides };
}

/**
 * Each frame the page asks for, the person's own turn and tilt kept (only a new view poses them):
 * a roof just closed keeps the zoom — the view moves only where it
 * lies off the screen, and then by the smallest move; one too big to fit at this zoom, and every
 * other frame, is posed (`pose`, flown to or set at once). A move asked while the view's middle
 * still glides rides with it. Once the view is the person's own, an ask that only makes room never
 * poses it: what it asks for slides into the room at the zoom there is (`cameraAnswer`). Gives back
 * the way to pose a view of the person's own asking as a frame is posed, for the room as it is now.
 */
export function useFrameOn(
  asked: CameraFrame,
  controls: RefObject<CameraControlsImpl | null>,
  view: FrameView,
  returned: RefObject<boolean>,
  pose: (move: boolean) => void,
): (pose: (move: boolean) => void) => void {
  const frameOn = asked.on;
  const { riding } = view;
  // A frame asked while the picture still has its old size waits for its new one (`resizing`).
  const waiting = useRef(false);
  useEffect(() => () => riding.current?.(), [riding]);
  const frame = () => {
    const answer = answerTo(asked, view.ownView, returned);
    if (answer === null) return;
    riding.current?.();
    const { shown, slides } = answer;
    const rig = controls.current;
    const ahead = view.ahead();
    const reads = rig !== null && shown !== null && frameOn === shown.on;
    const shift = reads ? shiftFor(rig, view, shown, ahead, slides) : null;
    if (rig === null || shift === null) {
      if (!slides) posed(rig, view, pose);
    } else if (shift.lengthSq() > 0) {
      view.letGo();
      moveBy(rig, shift, !view.still && glides(ahead), view);
    }
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new close is what asks for the frame
  useEffect(() => {
    waiting.current = frameOn !== null && resizing(view);
    if (!waiting.current) frame();
  }, [frameOn]);
  const { size, free } = view;
  // biome-ignore lint/correctness/useExhaustiveDependencies: the picture taking the frame's size runs the frame that waits
  useEffect(() => {
    if (!waiting.current || resizing(view)) return;
    waiting.current = false;
    frame();
  }, [size.width, size.height, free.wide, free.high]);
  return (own) => {
    riding.current?.();
    posed(controls.current, view, own);
  };
}

/**
 * The picture's size and the room round it come from two layouts while the canvas takes a new size
 * (the phone's keyboard going down, the phone turned): the room is the new one, the picture still the
 * old. A frame worked out then finds no room for its part and poses it close up; it waits instead.
 */
function resizing({ size, free }: FrameView): boolean {
  if (free.wide <= 0 || free.high <= 0) return false;
  return Math.abs(size.width - free.wide) > 1 || Math.abs(size.height - free.high) > 1;
}

/**
 * The camera kept for a frame and given back (`FrameKept`); called before `useFrameOn`, so it reads where
 * the camera stood. It is flown back as a frame is (`giveBack`), so the limits and the room it may look in
 * are set round it again: a point the card's frame left outside them is never cut off.
 */
export function useFrameKept(
  kept: FrameKept,
  controls: RefObject<CameraControlsImpl | null>,
  { grip, riding }: { readonly grip: Pick<CameraGrip, 'pinned'> } & Pick<FrameView, 'riding'>,
  giveBack: (view: ModelView) => void,
): void {
  const before = useRef<{ on: object; view: ModelView } | null>(null);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new frame to keep is what reads the camera
  useEffect(() => {
    const rig = controls.current;
    if (kept.keep === null || rig === null) return;
    riding.current?.();
    before.current = { on: kept.keep, view: rigView(rig, grip.pinned) };
  }, [kept.keep]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new ask to go back is what moves it
  useEffect(() => {
    const was = before.current;
    if (kept.back === null || was === null || kept.back.from !== was.on) return;
    before.current = null;
    giveBack(was.view);
  }, [kept.back]);
}
