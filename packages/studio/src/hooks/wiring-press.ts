'use client';
import type { StudioScreen, WiringPress } from '@raylinea/data/react';
import { type PointerEvent, type RefObject, useRef } from 'react';
import type { StudioDrive } from '../components/StudioCameraRig';
import type { WiringMarksHandle } from '../components/wiring-marks-handle';
import { pressMoved } from '../snap-reach';
import { type Finger, replayDown } from './finger-replay';
import { sightsNear, sightThrough } from './map-sights';

interface Xy {
  readonly x: number;
  readonly y: number;
}

/** A fast finger's two places farther apart than this are read between them too: no panel is skipped. */
const STEP_PX = 12;

/** The house as a press at a point of the page saw it; `null` before the scene was drawn. */
function pressAt(
  drive: RefObject<StudioDrive | null>,
  marks: RefObject<WiringMarksHandle | null>,
  { x, y }: Xy,
  touch: boolean,
): WiringPress | null {
  const now = marks.current?.now() ?? null;
  if (now === null || drive.current === null) return null;
  const at = { x: x - now.left, y: y - now.top };
  return {
    ...{ sight: sightThrough(drive, x, y), near: sightsNear(drive, x, y, touch) },
    screenOf: (east, north, up) => now.screen(east, up, -north),
    ...{ at, flat: drive.current.flat, tag: marks.current?.tagAt(at, touch) ?? null },
  };
}

/** The places between two, and the last. */
function stepsTo(from: Xy, to: Xy): readonly Xy[] {
  const count = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / STEP_PX));
  return Array.from({ length: count }, (_, i) => {
    const share = (i + 1) / count;
    return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
  });
}

interface Drag {
  readonly finger: Finger;
  readonly from: Xy;
  /** Where it was read last, and where the finger is now. */
  readonly last: Xy;
  readonly at: Xy;
  readonly moved: boolean;
  /** From the finger to the middle of what it holds: a thing never jumps under it. */
  readonly off: Xy;
  readonly paints: boolean;
}

/**
 * A finger or a mouse on the house in the Wiring step: it paints
 * panels onto the open string, pulls a cable's white dot, or carries what is in hand, and the camera
 * holds still as long. One release is one Undo step. A finger that paints sees the panel under it in the
 * loupe. Each part returns `true` when the press was the wiring's.
 */
export function useWiringDrag(
  studio: Pick<StudioScreen, 'wiring' | 'step' | 'result'>,
  drive: RefObject<StudioDrive | null>,
  marks: RefObject<WiringMarksHandle | null>,
  onAim: (at: Xy | null) => void,
) {
  const drag = useRef<Drag | null>(null);
  const frame = useRef<number | null>(null);
  const here = studio.step === 'wiring';
  const { press } = studio.wiring;
  const { shown: signs, moves: signMoves } = studio.result.approval;
  const picks = signs?.picking === true;
  const letGo = () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
    drag.current = null;
    drive.current?.hold(false);
    onAim(null);
  };
  const isTouch = (event: PointerEvent<HTMLDivElement>) => event.pointerType !== 'mouse';
  /** A mouse over the wiring says what a press there does. */
  const looksAt = (event: PointerEvent<HTMLDivElement>) => {
    const looks = here && !isTouch(event) && event.buttons === 0;
    if (here && !looks) return;
    const at = { x: event.clientX, y: event.clientY };
    const seen = looks ? pressAt(drive, marks, at, false) : null;
    event.currentTarget.dataset.wiring = (seen === null ? null : press.over(seen)) ?? '';
  };
  /** What the finger did since it was read last. */
  const readDrag = () => {
    frame.current = null;
    const held = drag.current;
    if (held === null || !held.moved) return;
    const { last, at, off } = held;
    if (last.x === at.x && last.y === at.y) return;
    for (const { x, y } of held.paints ? stepsTo(last, at) : [at]) {
      const seen = pressAt(drive, marks, { x: x + off.x, y: y + off.y }, false);
      if (seen !== null) press.dragTo(seen);
    }
    drag.current = { ...held, last: at };
  };
  /** A finger moves more often than a big site can be drawn: it is read once a picture, where it is then. */
  const dragOn = (held: Drag, event: PointerEvent<HTMLDivElement>) => {
    const moved = held.moved || pressMoved(held.from, event);
    if (!moved) return;
    const at = { x: event.clientX, y: event.clientY };
    drag.current = { ...held, moved, at };
    frame.current ??= requestAnimationFrame(readDrag);
    if (held.paints && isTouch(event)) onAim(at);
  };
  const cancel = () => {
    letGo();
    press.putBack();
  };
  /** A second finger is the map's: what the first one did is put back, and both pinch. */
  const pinches = (): boolean => {
    const first = drag.current;
    if (first === null) return false;
    cancel();
    replayDown({ ...first.finger, ...first.at });
    return true;
  };
  return {
    down: (event: PointerEvent<HTMLDivElement>): boolean => {
      // The first finger given again to the camera is the camera's alone.
      if (!here || !event.nativeEvent.isTrusted || event.button !== 0) return false;
      if (pinches() || !event.isPrimary) return false;
      const at = { x: event.clientX, y: event.clientY };
      const seen = pressAt(drive, marks, at, isTouch(event));
      const held = seen === null ? null : press.grab(seen);
      if (held === null) return false;
      // The page's words are never picked, and the map has the keys: Esc puts back what is in hand.
      event.preventDefault();
      const page = event.currentTarget.closest('.hg-studio');
      page?.querySelector<HTMLElement>('.hg-studio-scene')?.focus({ preventScroll: true });
      drive.current?.hold(true);
      event.currentTarget.setPointerCapture(event.pointerId);
      const paints = held.what === 'paint';
      drag.current = {
        finger: { id: event.pointerId, target: event.target, ...at },
        ...{ from: at, last: at, at, moved: false, paints },
        off: paints ? { x: 0, y: 0 } : held.off,
      };
      if (paints && isTouch(event)) onAim(at);
      return true;
    },
    move: (event: PointerEvent<HTMLDivElement>): boolean => {
      const held = drag.current;
      if (held === null) {
        looksAt(event);
        return false;
      }
      if (event.pointerId === held.finger.id) dragOn(held, event);
      return true;
    },
    /** `true` when the press was the wiring's: a panel tapped with its string open was painted by it. */
    up: (event: PointerEvent<HTMLDivElement>): boolean => {
      const held = drag.current;
      if (held === null) return false;
      if (event.pointerId !== held.finger.id) return true;
      readDrag();
      letGo();
      press.drop(held.moved);
      return true;
    },
    cancel: (event?: PointerEvent<HTMLDivElement>) => {
      const held = drag.current;
      if (held === null || (event !== undefined && event.pointerId !== held.finger.id)) return;
      cancel();
    },
    /**
     * A tap on the house is the step's own: no roof's sheet opens here. In the Result step it names the thing
     * that a note of the signs is about, while one is picked.
     */
    tap: (event: PointerEvent<HTMLDivElement>): boolean => {
      if (!here && !picks) return false;
      const at = { x: event.clientX, y: event.clientY };
      const seen = pressAt(drive, marks, at, isTouch(event));
      if (seen !== null && picks) signMoves.pickAt(seen);
      else if (seen !== null) press.tapAt(seen);
      // A number typed in a card is kept where it was typed, once the tap was read.
      const field = document.activeElement;
      if (field instanceof HTMLInputElement) field.blur();
      return true;
    },
  };
}
