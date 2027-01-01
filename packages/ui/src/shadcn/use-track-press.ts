import { useDirection } from '@base-ui/react/direction-provider';
import { type PointerEvent, type RefObject, useEffect, useRef, useState } from 'react';
import { fromStart } from '../primitives/along-line';

/** A finger or the mouse on a slider's track, from its press to its lift. */
interface Press {
  readonly pointer: number;
  readonly x: number;
  readonly y: number;
  /** How far from the knob's middle the knob was taken; 0 on the bare track. */
  readonly grip: number;
  taken: boolean;
}

export interface TrackPressMoves {
  /**
   * The press asks for the place `share` of the way along the track, 0 to 1. `from` is where it
   * began; `first` is true once a press.
   */
  readonly onTake: (share: number, from: number, first: boolean) => void;
  /** Let go where it stood. */
  readonly onKeep: () => void;
  /** The browser took the touch back for a scroll. */
  readonly onDrop: () => void;
}

const KNOB = '[data-slot="slider-thumb"]';

/** How far from its middle a press on the knob took it, so a knob held by its edge does not jump. */
function gripOf(target: EventTarget, x: number): number {
  const knob = target instanceof Element ? target.closest(KNOB) : null;
  if (knob === null) return 0;
  const box = knob.getBoundingClientRect();
  return x - (box.left + box.width / 2);
}

/**
 * The track reads the pointer itself, in place of Base UI's own reader. Base UI moves the value on a
 * finger's first touch and keeps the finger after the browser has taken it for a scroll, so a swipe up
 * a form that starts on a slider would change it. Here a mouse press takes the value at once; a finger
 * takes it on its first move that goes more sideways than up or down, or on a tap's lift.
 */
export function useTrackPress(
  rail: RefObject<HTMLElement | null>,
  disabled: boolean,
  { onTake, onKeep, onDrop }: TrackPressMoves,
) {
  const direction = useDirection();
  const area = useRef<HTMLDivElement>(null);
  const press = useRef<Press | null>(null);
  /** From the press to the lift: the knob's own CSS transition is off, so it keeps up with the finger. */
  const [pressing, setPressing] = useState(false);

  // Base UI hears a touch through a listener of its own on the control, above this area.
  useEffect(() => {
    const at = area.current;
    if (at === null) return;
    const keepHere = (event: TouchEvent) => event.stopPropagation();
    at.addEventListener('touchstart', keepHere, { passive: true });
    return () => at.removeEventListener('touchstart', keepHere);
  }, []);

  const shareAt = (x: number) => {
    const box = rail.current?.getBoundingClientRect();
    if (box === undefined || box.width === 0) return 0;
    return Math.max(0, Math.min(1, fromStart(box, x, direction) / box.width));
  };
  const take = (now: Press, event: PointerEvent) => {
    const first = !now.taken;
    now.taken = true;
    onTake(shareAt(event.clientX - now.grip), shareAt(now.x - now.grip), first);
  };
  const heldBy = (event: PointerEvent) =>
    press.current?.pointer === event.pointerId ? press.current : null;
  const end = () => {
    press.current = null;
    setPressing(false);
  };
  const handlers = {
    onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
      if (disabled || (event.pointerType === 'mouse' && event.button !== 0)) return;
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      const grip = gripOf(event.target, event.clientX);
      const now = {
        ...{ pointer: event.pointerId, x: event.clientX, y: event.clientY },
        ...{ grip, taken: false },
      };
      press.current = now;
      setPressing(true);
      if (event.pointerType === 'mouse') take(now, event);
    },
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      const now = heldBy(event);
      if (now === null) return;
      const sideways = Math.abs(event.clientX - now.x) > Math.abs(event.clientY - now.y);
      if (now.taken || sideways) take(now, event);
    },
    onPointerUp: (event: PointerEvent<HTMLDivElement>) => {
      const now = heldBy(event);
      if (now === null) return;
      take(now, event);
      end();
      onKeep();
    },
    onPointerCancel: (event: PointerEvent<HTMLDivElement>) => {
      if (heldBy(event) === null) return;
      end();
      onDrop();
    },
  };
  return { area, pressing, handlers };
}
