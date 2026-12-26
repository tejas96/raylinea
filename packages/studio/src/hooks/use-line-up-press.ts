'use client';
import type { StudioScreen } from '@raylinea/data/react';
import type { GroundPoint, SiteLineUp } from '@raylinea/domain';
import { type PointerEvent, type RefObject, useEffect, useInsertionEffect, useRef } from 'react';
import type { StudioDrive } from '../components/StudioCameraRig';
import { pressMoved } from '../snap-reach';
import { type Finger, replayDown } from './finger-replay';
import { useLineUpScene } from './use-line-up-scene';

/** The finger's half-width: a drawn corner this near the second tap is the one meant. */
const FINGER_PX = 22;
/** Shift and an arrow key: ten 10 cm steps, a metre. */
const SHIFT_STEPS = 10;

/** Each arrow key's way on the screen, east and north. */
const ARROW_KEYS: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

/** A menu or a list of choices: its arrows are its own, never the photo's. */
const MENU_KEYS = '[role="menu"], [role="listbox"], [role="radiogroup"]';

/**
 * A key while the sheet is open: `true` when the sheet took it. Its arrows act anywhere on the page
 * (owner ruling) but in a menu, and never during Match a corner, whose taps are the step's.
 */
function sheetKey(event: KeyboardEvent, lineUp: StudioScreen['lineUp'], turnOf: () => number) {
  const target = event.target;
  const typing = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
  if (typing || event.metaKey || event.ctrlKey || event.altKey) return false;
  if (lineUp.sheet.match !== null) return false;
  if (target instanceof Element && target.closest(MENU_KEYS) !== null) return false;
  const arrow = ARROW_KEYS[event.key];
  if (arrow !== undefined) {
    lineUp.moves.key(arrow[0], arrow[1], turnOf(), event.shiftKey ? SHIFT_STEPS : 1);
    return true;
  }
  if (event.key !== 'Enter' || target instanceof HTMLButtonElement) return false;
  lineUp.moves.close();
  return true;
}

type Handlers = {
  readonly onPointerDownCapture?: (event: PointerEvent<HTMLDivElement>) => void;
  readonly onPointerDown: (event: PointerEvent<HTMLDivElement>) => void;
  readonly onPointerMove: (event: PointerEvent<HTMLDivElement>) => void;
  readonly onPointerUp: (event: PointerEvent<HTMLDivElement>) => void;
  readonly onPointerCancel: () => void;
  readonly onPointerLeave: (event: PointerEvent<HTMLDivElement>) => void;
};

/**
 * Line up the picture's presses on the map (RFC "Line up the true-position picture in 2D", P5):
 * while the sheet is open one finger or the mouse drags the photo under the lines, shown live and
 * saved once on release; a second finger ends the drag where it is and the two pan and zoom; the
 * wheel zooms as ever. During Match a corner a tap is the step's. While the sheet is open its keys
 * are its own: an arrow moves the photo 10 cm the way it points, Shift and an arrow 1 m, and Enter
 * is Done (owner ruling, 29 Nov); closed, the arrows pan the map as before.
 */
export function useLineUpPress(
  studio: StudioScreen,
  drive: RefObject<StudioDrive | null>,
  turnOf: () => number,
) {
  const { lineUp } = studio;
  const live = lineUp.sheet.open && studio.view === 'top';
  const fingers = useRef(new Map<number, Finger>());
  const pinched = useRef(false);
  // Where the press came down and where it is now: a second finger ends the drag there.
  const press = useRef<{ x: number; y: number; nowX: number; nowY: number; moved: boolean } | null>(
    null,
  );
  const grab = useRef<{ from: GroundPoint; was: SiteLineUp } | null>(null);
  const at = (x: number, y: number) => drive.current?.groundAt(x, y, 0) ?? null;
  const dragTo = (x: number, y: number): GroundPoint | null => {
    const held = grab.current;
    const now = at(x, y);
    if (held === null || now === null) return null;
    return {
      east: held.was.east + now.east - held.from.east,
      north: held.was.north + now.north - held.from.north,
    };
  };
  const endDrag = (to: GroundPoint | null) => {
    const held = grab.current;
    grab.current = null;
    if (held !== null && press.current?.moved === true) lineUp.moves.drag(to ?? held.was, true);
  };

  // The sheet's keys come before the map's own: a key it takes is never the map's or the page's.
  const keyed = useRef({ live, lineUp, turnOf });
  useInsertionEffect(() => {
    keyed.current = { live, lineUp, turnOf };
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const now = keyed.current;
      if (!now.live || !sheetKey(event, now.lineUp, now.turnOf)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, []);

  const onPointerDownCapture = (event: PointerEvent<HTMLDivElement>): boolean => {
    // The line-up's note is said once: a press on the map puts it away.
    if (lineUp.note !== null) lineUp.moves.shutNote();
    if (!live || !event.nativeEvent.isTrusted) return false;
    if (event.isPrimary) {
      fingers.current.clear();
      pinched.current = false;
    }
    const [first] = fingers.current.values();
    fingers.current.set(event.pointerId, {
      id: event.pointerId,
      target: event.target,
      x: event.clientX,
      y: event.clientY,
    });
    if (first === undefined) {
      drive.current?.hold(true);
      return true;
    }
    // A second finger: the drag ends where it is, and both fingers are the camera's.
    if (!pinched.current) {
      pinched.current = true;
      const held = press.current;
      endDrag(held === null ? null : dragTo(held.nowX, held.nowY));
      press.current = null;
      drive.current?.hold(false);
      replayDown(first);
    }
    return true;
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>): boolean => {
    if (!live) return false;
    // The first finger given again to the camera is the camera's alone.
    if (!event.nativeEvent.isTrusted || pinched.current) return true;
    // Only the main button drags the photo: right and middle clicks move and keep nothing.
    if (event.pointerType === 'mouse' && event.button !== 0) return true;
    const { clientX: x, clientY: y } = event;
    press.current = { x, y, nowX: x, nowY: y, moved: false };
    const from = lineUp.sheet.match === null ? at(x, y) : null;
    grab.current = from === null ? null : { from, was: lineUp.shown };
    // A mouse let go over the sheet or the head still ends the drag here.
    event.currentTarget.setPointerCapture(event.pointerId);
    return true;
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>): boolean => {
    if (!live) return endClosed();
    const held = press.current;
    if (held === null || pinched.current) return true;
    held.nowX = event.clientX;
    held.nowY = event.clientY;
    if (pressMoved(held, event)) held.moved = true;
    const to = held.moved ? dragTo(event.clientX, event.clientY) : null;
    if (to !== null) lineUp.moves.drag(to, false);
    return true;
  };

  // Match a corner's tap: a drawn corner within a finger of it is the one meant.
  const matchTap = (x: number, y: number) => {
    const a = at(x, y);
    const b = at(x + FINGER_PX, y);
    const reach = a === null || b === null ? 0 : Math.hypot(b.east - a.east, b.north - a.north);
    lineUp.moves.tapAt(a, reach);
  };
  // The sheet closed under the hand: a press still held ends, moving nothing.
  const endClosed = (): boolean => {
    const held = press.current !== null || fingers.current.size > 0;
    if (held) cancel();
    return held;
  };

  const onPointerUp = (event: PointerEvent<HTMLDivElement>): boolean => {
    if (!live) return endClosed();
    fingers.current.delete(event.pointerId);
    const held = press.current;
    if (fingers.current.size === 0) {
      drive.current?.hold(false);
      pinched.current = false;
    }
    if (held === null) return true;
    const { clientX: x, clientY: y } = event;
    endDrag(dragTo(x, y));
    press.current = null;
    if (!held.moved && lineUp.sheet.match !== null) matchTap(x, y);
    return true;
  };

  const cancel = () => {
    // A drag cancelled moves nothing: it ends where it began.
    endDrag(null);
    press.current = null;
    fingers.current.clear();
    pinched.current = false;
    drive.current?.hold(false);
  };

  /** The scene's handlers with the line-up's first: a press it takes is not the studio's. */
  const wrap = (studio: Handlers): Handlers => ({
    ...studio,
    onPointerDownCapture: (event) => {
      if (!onPointerDownCapture(event)) studio.onPointerDownCapture?.(event);
    },
    onPointerDown: (event) => {
      if (onPointerDown(event)) return;
      studio.onPointerDown(event);
    },
    onPointerMove: (event) => {
      if (!onPointerMove(event)) studio.onPointerMove(event);
    },
    onPointerUp: (event) => {
      if (!onPointerUp(event)) studio.onPointerUp(event);
    },
    onPointerCancel: () => {
      cancel();
      studio.onPointerCancel();
    },
  });
  return { press: wrap, scene: useLineUpScene(studio) };
}
