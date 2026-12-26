'use client';
import type { ScreenPoint } from '@raylinea/domain';
import CameraControlsImpl from 'camera-controls';
import { type RefObject, useEffect, useInsertionEffect, useState } from 'react';
import { CameraGrip } from '../components/camera-grip';
import type { GripParts } from '../components/camera-point';
import type { OwnView } from './use-own-view';

const { ACTION } = CameraControlsImpl;

/** A press that moves this far, in CSS pixels, is the person's own move of the map; less is a tap. */
const MOVED_PX = 6;

/** The grip for the rig's life, fed the parts of the render React committed. */
export function useGrip(parts: () => GripParts | null): CameraGrip {
  const [grip] = useState(() => new CameraGrip());
  useInsertionEffect(() => {
    grip.parts = parts;
  });
  return grip;
}

interface Finger extends ScreenPoint {
  readonly moved: boolean;
  /** Its press was given again (`replayDown`): it stands where it first came down, not where it is now. */
  readonly again: boolean;
}

/** The middle of the fingers on the map. */
function middleOf(fingers: ReadonlyMap<number, Finger>): ScreenPoint {
  const all = [...fingers.values()];
  const sum = all.reduce((to, { x, y }) => ({ x: to.x + x, y: to.y + y }), { x: 0, y: 0 });
  return { x: sum.x / all.length, y: sum.y / all.length };
}

/** How far apart two fingers are, in CSS pixels; 0 with any other number of them. */
function spreadOf(fingers: ReadonlyMap<number, Finger>): number {
  const [a, b, c] = [...fingers.values()];
  return a === undefined || b === undefined || c !== undefined
    ? 0
    : Math.hypot(a.x - b.x, a.y - b.y);
}

/** What the library does for the hand on the map now: the button held, or the fingers down. */
function handOf(rig: CameraControlsImpl, count: number, button: number | null): number {
  if (button !== null) {
    const { left, middle, right } = rig.mouseButtons;
    return [left, middle, right][button] ?? ACTION.NONE;
  }
  const { one, two, three } = rig.touches;
  return [ACTION.NONE, one, two, three][count] ?? ACTION.NONE;
}

const TURNS: ReadonlySet<number> = new Set([ACTION.ROTATE, ACTION.TOUCH_ROTATE]);
const MOVES: ReadonlySet<number> = new Set([ACTION.TRUCK, ACTION.TOUCH_TRUCK]);

/**
 * The person's hand on the map, told to the grip: what is pressed is pinned, a move carries it, two
 * fingers apart bring it nearer, and each finger that comes or goes pins afresh. A press that holds the
 * camera still (a corner, a row, a leg) is never one. Past a tap's jitter the view is the person's own.
 */
export function useHandOnMap(
  grip: CameraGrip,
  rig: RefObject<CameraControlsImpl | null>,
  map: HTMLCanvasElement,
  own: OwnView,
): void {
  useEffect(() => {
    const host = map.closest<HTMLElement>('.hg-studio-scene');
    if (host === null) return;
    const fingers = new Map<number, Finger>();
    let button: number | null = null;
    /** What the hand did at the last press. */
    let did: number | null = null;
    const hand = () => {
      const controls = rig.current;
      if (controls === null || !controls.enabled || fingers.size === 0) return null;
      return handOf(controls, fingers.size, button);
    };
    const press = () => {
      const now = hand();
      did = now;
      if (now === null) return;
      own.pressed();
      const { x, y } = middleOf(fingers);
      grip.press(x, y, TURNS.has(now));
    };
    const down = (event: PointerEvent) => {
      const { pointerId: id, clientX: x, clientY: y, isTrusted } = event;
      const was = isTrusted ? undefined : fingers.get(id);
      fingers.set(id, was ?? { x, y, moved: false, again: !isTrusted });
      button = event.pointerType === 'mouse' ? event.button : null;
      press();
    };
    /** The fingers carry the map, and bring it as near as they go apart: both points stay under them. */
    const carry = (was: number) => {
      const spread = spreadOf(fingers);
      if (was > 0 && spread > 0) grip.pinch(was / spread);
      const { x, y } = middleOf(fingers);
      grip.carry(x, y);
    };
    const moved = (now: number, again: boolean, was: number) => {
      own.taken();
      if (again) press();
      else if (MOVES.has(now)) carry(was);
    };
    const move = (event: PointerEvent) => {
      const { pointerId, clientX: x, clientY: y } = event;
      const from = fingers.get(pointerId);
      // Under the jitter the finger is counted from where it came down.
      if (from === undefined || !(from.moved || Math.hypot(x - from.x, y - from.y) > MOVED_PX))
        return;
      const now = hand();
      // Space held, or a tilt read from the two fingers: what lies under the hand is pinned afresh.
      if (now !== null && now !== did) press();
      const was = spreadOf(fingers);
      fingers.set(pointerId, { x, y, moved: true, again: false });
      if (now !== null) moved(now, from.again, was);
    };
    const up = (event: PointerEvent) => {
      if (!fingers.delete(event.pointerId)) return;
      if (fingers.size === 0) grip.release();
      else press();
    };
    host.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      grip.release();
      host.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [grip, rig, map, own]);
}
