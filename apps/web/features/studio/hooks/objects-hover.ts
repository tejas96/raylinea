'use client';
import { objectsEnterOf, type StudioScreen } from '@raylinea/data/react';
import type { GroundPoint } from '@raylinea/domain';
import { useDesktopShell } from '@raylinea/ui';
import { type PointerEvent, type RefObject, useEffect, useRef } from 'react';
import type { StudioDrive } from '../components/camera-drive';
import { turnTowards } from '../components/objects-turn-handle';
import { pointerScaleAt } from '../snap-reach';
import { sightThrough } from './map-sights';
import { type SizePress, sizePressed, turnPressed, useThingCursor } from './objects-handle-press';
import { isDrag, useLockedPress } from './objects-locked-press';

interface Press {
  readonly onPointerMove: (event: PointerEvent<HTMLDivElement>) => void;
}

/** A press on a thing's mark — a length's figure — is the mark's own, never the map's. */
export const onObjectMark = (target: EventTarget | null) =>
  target instanceof Element && target.closest('[data-object-mark]') !== null;

/**
 * While a kind waits to be placed (frame 7), a mouse over the model carries its glass
 * copy, standing on what is under it, pulled to the walls and edges near it; off the model the copy
 * stays where it was, so the pill's act can place it. A finger moves the map: on a phone the copy
 * waits at the map's middle (`useObjectsMiddleAim`).
 */
export function withObjectsHover<P extends Press>(
  studio: Pick<StudioScreen, 'objects'>,
  drive: RefObject<StudioDrive | null>,
  press: P,
): P {
  if (studio.objects.state.job?.kind !== 'placing') return press;
  const { moves } = studio.objects;
  return {
    ...press,
    onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
      press.onPointerMove(event);
      // Over the copy's own lengths the copy stays, so a length can be reached and tapped.
      if (event.pointerType !== 'mouse' || onObjectMark(event.target)) return;
      // A window that changes size moves the map under a mouse at rest: the copy stays where it was said.
      if (event.movementX === 0 && event.movementY === 0) return;
      const { clientX: x, clientY: y } = event;
      moves.hoverAt(sightThrough(drive, x, y), pointerScaleAt(drive.current, x, y, false));
    },
  };
}

/** The copy at the map's middle moves when the map has moved this far, and this often at most. */
const AIM_STEP_M = 0.05;
const AIM_EVERY_MS = 80;
/** Where the middle meets a wall, the copy is tried this many pixels higher, up to half the map. */
const AIM_TRY_PX = 16;

/**
 * The copy to the map's middle, where the map has moved since `last`: the middle, or the nearest
 * point above it where a thing can stand — a tall house's wall may fill the middle, its roof just
 * over it. Returns what it aimed at.
 */
function aimAtMiddle(
  drive: RefObject<StudioDrive | null>,
  moves: StudioScreen['objects']['moves'],
  phone: boolean,
  last: { at: GroundPoint; time: number } | null,
  time: number,
): { at: GroundPoint; time: number } | null {
  const middle = drive.current?.middle();
  const at = middle === undefined ? null : (drive.current?.groundAt(middle.x, middle.y, 0) ?? null);
  // A map with no size yet (its pane closed or opening) has no middle to stand on.
  if (middle === undefined || middle.y === 0 || at === null) return last;
  const still =
    last !== null &&
    (time - last.time < AIM_EVERY_MS ||
      Math.hypot(at.east - last.at.east, at.north - last.at.north) <= AIM_STEP_M);
  if (still) return last;
  const { x, y } = middle;
  for (let up = 0; up <= y / 2; up += AIM_TRY_PX) {
    if (
      moves.hoverAt(sightThrough(drive, x, y - up), pointerScaleAt(drive.current, x, y - up, phone))
    )
      break;
  }
  return { at, time };
}

/**
 * Where a kind waits to be placed, its glass copy first stands at the map's middle (frame 7). On a phone it stays there while the map moves under it, and the slim pill's act places
 * it; on a desktop the mouse takes it from there.
 */
export function useObjectsMiddleAim(
  studio: Pick<StudioScreen, 'objects'>,
  drive: RefObject<StudioDrive | null>,
) {
  const phone = useDesktopShell() === false;
  const placing = studio.objects.state.job?.kind === 'placing';
  const { moves } = studio.objects;
  useEffect(() => {
    if (!placing) return;
    let frame = 0;
    let last: { at: GroundPoint; time: number } | null = null;
    const aim = (time: number) => {
      last = aimAtMiddle(drive, moves, phone, last, time);
      // A loop only on a phone, and only while a kind waits: it ends with the job.
      if (phone) frame = requestAnimationFrame(aim);
    };
    frame = requestAnimationFrame(aim);
    return () => cancelAnimationFrame(frame);
  }, [placing, phone, moves, drive]);
}

/**
 * The Objects step takes every tap on the model while it is in hand: it places,
 * picks or lets go, and the roof's own taps never come. `false` in the Roof step.
 */
export function objectsTookTap(
  studio: Pick<StudioScreen, 'objects'>,
  drive: RefObject<StudioDrive | null>,
  x: number,
  y: number,
  touch: boolean,
): boolean {
  const scale = pointerScaleAt(drive.current, x, y, touch);
  return studio.objects.moves.tapAt(sightThrough(drive, x, y), scale);
}

/**
 * A press on the picked thing drags it (frame 10), by mouse or by finger, in 3D or
 * from above: the camera holds still while it is held, and one release keeps it, one Undo step. A
 * press that never moves is a tap. Each part returns `true` when the press was the drag's.
 */
export function useObjectsDrag(
  studio: Pick<StudioScreen, 'objects' | 'objectsDrawn' | 'editing' | 'view'>,
  drive: RefObject<StudioDrive | null>,
) {
  // The press held, and the finger or mouse that holds it: another finger is the camera's. A
  // press on the turn handle turns the thing round its middle instead of moving it.
  const held = useRef<{
    x: number;
    y: number;
    moved: boolean;
    pointer: number;
    turn: { readonly middle: GroundPoint } | null;
    size: SizePress | null;
  } | null>(null);
  const { moves, here } = studio.objects;
  const locked = useLockedPress(moves.sayLocked);
  const sightOf = (x: number, y: number) => sightThrough(drive, x, y);
  const cursor = useThingCursor(studio, drive);
  const letGo = () => {
    held.current = null;
    drive.current?.hold(false);
    cursor.clear();
  };
  // A handle held to a point of the ground: a size handle resizes, the turn knob turns.
  const handleTo = (
    press: {
      readonly size: SizePress | null;
      readonly turn: { readonly middle: GroundPoint } | null;
    },
    at: GroundPoint | null,
    event: PointerEvent<HTMLDivElement>,
  ) => {
    if (at === null) return;
    if (press.size !== null) moves.slideSize(press.size.frame, press.size.corner, at);
    else if (press.turn !== null)
      moves.slideTurn(turnTowards(press.turn.middle, at, event.shiftKey));
  };
  return {
    down: (event: PointerEvent<HTMLDivElement>): boolean => {
      locked.clear();
      const own = !here || !event.nativeEvent.isTrusted || event.button !== 0;
      if (own || !event.isPrimary) return false;
      // A size handle and the turn handle win over a length's figure, whose finger target may
      // reach over them; a size handle, at the thing's corner, wins over the thing itself.
      const size = sizePressed(studio, drive.current, event);
      const turn = size === null ? turnPressed(studio, drive.current, event) : null;
      const handle = size !== null || turn !== null;
      if (!handle && onObjectMark(event.target)) return false;
      const taken = handle ? 'held' : moves.grab(sightOf(event.clientX, event.clientY));
      locked.down(event, taken);
      if (taken !== 'held') return false;
      // Before the camera hears the press: it holds still, and the holder keeps the pointer.
      drive.current?.hold(true);
      event.currentTarget.setPointerCapture(event.pointerId);
      const { clientX: x, clientY: y, pointerId: pointer } = event;
      held.current = { x, y, moved: false, pointer, turn, size };
      cursor.held(event, turn !== null);
      return true;
    },
    move: (event: PointerEvent<HTMLDivElement>): boolean => {
      const press = held.current;
      if (press === null) {
        cursor.hover(event);
        locked.move(event);
      }
      if (press === null || event.pointerId !== press.pointer) return false;
      if (!press.moved && isDrag(press, event)) press.moved = true;
      if (!press.moved) return true;
      if (press.size !== null || press.turn !== null) {
        handleTo(press, drive.current?.groundAt(event.clientX, event.clientY, 0) ?? null, event);
      } else {
        const { clientX: x, clientY: y } = event;
        moves.dragTo(
          sightOf(x, y),
          pointerScaleAt(drive.current, x, y, event.pointerType !== 'mouse'),
        );
      }
      return true;
    },
    /**
     * `true` when the press was the step's own — a drag ended here, or a press on a mark; a press
     * that never moved goes on as a tap.
     */
    up: (event: PointerEvent<HTMLDivElement>): boolean => {
      const press = held.current;
      locked.clear();
      if (press === null) return onObjectMark(event.target);
      // Another finger lifting while one holds the thing: the drag goes on.
      if (event.pointerId !== press.pointer) return true;
      letGo();
      // The mouse rests where it let go: its cursor says what a press there does now.
      cursor.hover(event);
      // A turn or a size is kept as it was let go, one Undo step; a press on a handle is never a tap.
      const handle = press.turn !== null || press.size !== null;
      if (handle) moves.keep();
      else if (press.moved) moves.drop();
      else moves.dropCancel();
      return press.moved || handle;
    },
    /**
     * The system took a press away: the drag ends when it was the drag's own finger, or when
     * another part takes the whole press (no event).
     */
    cancel: (event?: PointerEvent<HTMLDivElement>) => {
      const press = held.current;
      locked.clear();
      if (press === null || (event !== undefined && event.pointerId !== press.pointer)) return;
      letGo();
      if (press.turn !== null || press.size !== null) moves.dropHeld();
      else moves.dropCancel();
    },
  };
}

/** Whether a key comes from a field, where it is the field's. */
const inField = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/** A control that answers Enter itself: a button, a link, a box to type in; a slider does not. */
const ownsEnter = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.closest('button, a, [role="button"], [role="radio"], [role="tab"]') !== null ||
    (inField(target) && !(target instanceof HTMLInputElement && target.type === 'range')));

/** Enter runs the main act of what is in hand, unless the control it was pressed on answers it. */
function enterPressed(event: KeyboardEvent, enter: (() => void) | null): void {
  // A button's Enter is its own, and a typed number's; a slider's is the act's.
  if (enter === null || ownsEnter(event.target)) return;
  event.preventDefault();
  enter();
}

/** What the step's keys read as they are now. */
interface KeysNow {
  readonly enter: (() => void) | null;
  readonly panel: boolean;
  readonly job: boolean;
  readonly picked: boolean;
  readonly editable: boolean;
  readonly moves: StudioScreen['objects']['moves'];
}

/** A key pressed in the Objects step: Enter, Esc, Delete or Backspace, each as `keyAct` says. */
function objectsKeyed(event: KeyboardEvent, now: KeysNow): void {
  if (event.defaultPrevented) return;
  if (event.key === 'Enter') {
    enterPressed(event, now.enter);
    return;
  }
  if (inField(event.target) || now.panel) return;
  const act = keyAct(event.key, now);
  if (act === null) return;
  event.preventDefault();
  if (act === 'stop') now.moves.stop();
  else if (act === 'let_go') now.moves.pick(null);
  else now.moves.remove();
}

/** What a key does in the Objects step, or `null`. */
function keyAct(
  key: string,
  { job, picked, editable }: { job: boolean; picked: boolean; editable: boolean },
): 'stop' | 'let_go' | 'remove' | null {
  if (key === 'Escape') return job ? 'stop' : picked ? 'let_go' : null;
  const removes = key === 'Delete' || key === 'Backspace';
  return removes && editable && picked && !job ? 'remove' : null;
}

/**
 * The Objects step's keys on a desktop: Esc stops the job in hand, else lets
 * go of the picked thing (a panel closes on its own Esc first); Delete or Backspace removes it.
 */
export function useObjectsKeys(
  objects: StudioScreen['objects'],
  editable: boolean,
  /** Measure runs: its own keys hold, and the things' wait. */
  measuring: boolean,
): void {
  const { here, moves, state } = objects;
  const job = state.job !== null;
  const picked = state.picked !== null;
  const panel = state.panel !== null;
  // Enter: the main act of what is in hand (`objectsEnterOf`): Place, Move it here, Keep.
  const enter = objectsEnterOf(objects, editable);
  useEffect(() => {
    if (!here || measuring) return;
    const onKey = (event: KeyboardEvent) =>
      objectsKeyed(event, { enter, panel, job, picked, editable, moves });
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [here, measuring, moves, job, picked, panel, editable, enter]);
}
