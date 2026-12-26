'use client';
import type { GroundBox } from '@raylinea/domain';
import { theme } from '@raylinea/theme';
import type CameraControlsImpl from 'camera-controls';
import { type RefObject, useEffect, useRef } from 'react';
import { type PerspectiveCamera, Vector3 } from 'three';
import type { CameraFraming } from '../components/camera-framing';
import { fieldOfView } from '../components/camera-limits';
import type { CameraFrame, MiddleShift } from '../components/camera-reveal';
import { eased } from '../components/StudioRoofMotion';
import type { ChromeRoom } from './use-chrome-room';

/** Room kept between the roofs and a panel's top edge, in CSS pixels, before the view must move. */
const CLEAR_PX = 16;

/** Whether every corner of the held ground lands in the free room on the screen. */
function roofsClear(
  camera: PerspectiveCamera,
  ground: GroundBox,
  size: { readonly width: number; readonly height: number },
  free: { readonly top: number; readonly bottom: number },
): boolean {
  camera.updateMatrixWorld();
  const corner = new Vector3();
  for (const east of [ground.west, ground.east]) {
    for (const north of [ground.south, ground.north]) {
      corner.set(east, 0, -north).project(camera);
      const y = ((1 - corner.y) / 2) * size.height;
      if (y < free.top + CLEAR_PX || y > size.height - free.bottom - CLEAR_PX) return false;
    }
  }
  return true;
}

/**
 * The view's middle in the free room between the bars (a platform adapter). The map moves only when
 * it must: while a roof is drawn or its sheet is open, or Roofs or the picker is open, the bars changing leave the view
 * where it is while what is drawn stays clear of them — a corner tapped stays under the finger —
 * and the view comes back to the middle once that ends. Otherwise
 * the middle glides over the emphasised duration as the panel slides, never a jump of the whole
 * picture. Under reduced motion, and on the first measure, it is there at once.
 *
 * It gives back the way to settle a held view: a frame that poses the camera anew counts on the
 * middle of the room as it is now, or its roof comes to stand behind the sheet that asked for it. And
 * how far the middle has still to glide: a reveal asked as a sheet slides in is judged where the view
 * will stand, or it moves the camera for room the glide gives anyway, and the house stays off to one
 * side once the sheet closes.
 */
export function useGlidingMiddle(
  camera: PerspectiveCamera,
  size: { readonly width: number; readonly height: number },
  free: Pick<ChromeRoom, 'top' | 'bottom' | 'start' | 'end'>,
  how: {
    readonly still: boolean;
    /** The view held still as the bars change, while its ground stays clear of them; `null` settles it. */
    readonly held: { readonly clear: GroundBox | null } | null;
    /** The view on show: a new one is laid again, never kept. */
    readonly view: string;
    /** The camera is still flying to a pose: what it shows now is not where it lands. */
    readonly flying: () => boolean;
  },
  invalidate: () => void,
): { readonly settle: () => void; readonly ahead: () => MiddleShift; readonly stop: () => void } {
  const middle = useRef<MiddleShift | null>(null);
  /** Where the middle is gliding to; where it stands while it holds. */
  const goal = useRef<MiddleShift | null>(null);
  const gliding = useRef(0);
  // What the middle was last laid for: kept only while the screen and the view stay the same.
  const laidFor = useRef('');
  const { width, height } = size;
  const { still, held, view, flying } = how;
  const holding = held !== null;
  const lay = (across: number, down: number) => {
    middle.current = { across, down };
    camera.setViewOffset(width, height, across, down, width, height);
    camera.updateProjectionMatrix();
    invalidate();
  };
  const settle = () => {
    const to = { across: (free.end - free.start) / 2, down: (free.bottom - free.top) / 2 };
    const from = middle.current;
    goal.current = to;
    cancelAnimationFrame(gliding.current);
    if (from === null || still || (from.down === to.down && from.across === to.across)) {
      lay(to.across, to.down);
      return;
    }
    const start = performance.now();
    const ms = theme.motion.durations.emphasised;
    const step = (now: number) => {
      const s = eased((now - start) / ms);
      lay(from.across + (to.across - from.across) * s, from.down + (to.down - from.down) * s);
      if (s < 1) gliding.current = requestAnimationFrame(step);
    };
    gliding.current = requestAnimationFrame(step);
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: the room and the hold are what move the middle; the held ground is read as it stands
  useEffect(() => {
    camera.fov = fieldOfView();
    const now = `${width}x${height}:${view}`;
    const same = laidFor.current === now;
    laidFor.current = now;
    // A hold with ground to keep clear is judged where the camera is, so not while it flies; a
    // firm hold (drawing, a roof's sheet) holds whatever the camera does: the sheet's roof is kept
    // clear by the camera's own smallest move, which the middle must not add to.
    if (
      middle.current !== null &&
      same &&
      held !== null &&
      (held.clear === null || (!flying() && roofsClear(camera, held.clear, size, free)))
    ) {
      // A glide the change cut short stays where it stopped.
      goal.current = middle.current;
      invalidate();
      return;
    }
    settle();
    return () => cancelAnimationFrame(gliding.current);
  }, [
    free.top,
    free.bottom,
    free.start,
    free.end,
    width,
    height,
    camera,
    invalidate,
    still,
    holding,
    view,
  ]);
  const ahead = (): MiddleShift => {
    const [now, to] = [middle.current, goal.current];
    if (now === null || to === null) return { across: 0, down: 0 };
    return { across: to.across - now.across, down: to.down - now.down };
  };
  /** A hand on the map: the middle stays where the glide had come to. */
  const stop = () => {
    cancelAnimationFrame(gliding.current);
    goal.current = middle.current;
  };
  return { settle, ahead, stop };
}

/**
 * A roof's height changed — it arrives from the map after the roof closed, or its slider moves — raises
 * where the camera looks by as much, keeping the turn and the zoom: a tower's top comes into the frame,
 * out from under the head. A height that is new because another roof is looked at, as a sheet opens or
 * closes, is only noted: the frame asked with it has moved the view already, and a lift would push the
 * roof back behind its sheet. A view the person moved stays.
 * The web's half: the camera rig's controls, moved once for each whole metre the look point moves.
 */
export function useLookHeight(
  controls: RefObject<CameraControlsImpl | null>,
  /** The view the rig has posed, `null` before its first pose. */
  posed: RefObject<object | null>,
  /** How high the camera looks now, and whether the view is the person's own: a late height never moves it. */
  { lookUp, own }: Pick<CameraFraming, 'lookUp' | 'own'>,
  upM: number,
  { on, sheet }: Pick<CameraFrame, 'on' | 'sheet'>,
  still: boolean,
  invalidate: () => void,
) {
  const metres = Math.round(upM);
  const looked = useRef({ on, sheet });
  // biome-ignore lint/correctness/useExhaustiveDependencies: each whole metre the look point moves asks once
  useEffect(() => {
    const before = looked.current;
    looked.current = { on, sheet };
    const rig = controls.current;
    if (rig === null || posed.current === null || own()) return;
    if (Math.round(lookUp.current) === metres) return;
    const by = upM - lookUp.current;
    lookUp.current = upM;
    if (before.on !== on || before.sheet !== sheet) return;
    const target = rig.getTarget(new Vector3());
    void rig.moveTo(target.x, target.y + by, target.z, !still);
    invalidate();
  }, [metres, on, sheet]);
}
