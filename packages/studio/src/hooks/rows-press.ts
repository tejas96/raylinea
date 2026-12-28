'use client';
import { type RowGrip, type StudioScreen, typesText } from '@raylinea/data/react';
import { type PointerEvent, type RefObject, useEffect, useRef } from 'react';
import type { StudioDrive } from '../components/StudioCameraRig';
import type { WiringMarksHandle } from '../components/wiring-marks-handle';
import { pointerScaleAt } from '../snap-reach';
import { useBoxDrag, useGroundDrag } from './area-press';
import { keyFieldOf, keysOwnedAt } from './key-field';
import { sightsNear, sightThrough } from './map-sights';
import { useObjectsDrag } from './objects-hover';
import { useSteelLegPress } from './steel-leg-press';
import { useSteelPartPress } from './steel-part-press';
import { useWiringDrag } from './wiring-press';

/** A press that moves less than this, in CSS pixels, is a tap; more drags what it holds. */
const DRAG_PX = 6;

/** The handle a press lies on; `null` on the model itself. */
function gripOf(target: EventTarget | null): RowGrip | null {
  const mark = target instanceof Element ? target.closest<HTMLElement>('[data-row-grip]') : null;
  const grip = mark?.dataset.rowGrip;
  return grip === 'turn' || grip === 'first' || grip === 'last' ? grip : null;
}

/** A mark with an act of its own (a distance, a − or +): a press on it is never the row's. */
const onMark = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest('[data-object-mark]') !== null;

/**
 * A press on the row in hand drags it, on its knob turns it, and on an end makes it longer or shorter,
 * by mouse or by finger, in the top view and in 3D: the camera holds
 * still while it is held, and one release keeps it, one Undo step. A press that never moves is a tap.
 * Each part returns `true` when the press was the row's.
 */
function useRowsDrag(studio: Pick<StudioScreen, 'panels'>, drive: RefObject<StudioDrive | null>) {
  const held = useRef<{
    x: number;
    y: number;
    moved: boolean;
    pointer: number;
    grip: RowGrip | null;
  } | null>(null);
  const { here, row, rowMoves: moves } = studio.panels;
  const letGo = () => {
    held.current = null;
    drive.current?.hold(false);
  };
  return {
    down: (event: PointerEvent<HTMLDivElement>): boolean => {
      if (!here || row === null) return false;
      if (!event.nativeEvent.isTrusted || event.button !== 0 || !event.isPrimary) {
        return false;
      }
      const grip = gripOf(event.target);
      if (grip === null && onMark(event.target)) return false;
      const { clientX: x, clientY: y, pointerId: pointer } = event;
      const near = sightsNear(drive, x, y, event.pointerType !== 'mouse');
      if (!moves.grab(grip ?? 'move', sightThrough(drive, x, y), near)) return false;
      // A finger held still must never pick the page's words, nor open the phone's Copy menu.
      event.preventDefault();
      // Nor does the browser give the map its keys then: the arrows move this row.
      const studio = event.currentTarget.closest('.hg-studio');
      studio?.querySelector<HTMLElement>('.hg-studio-scene')?.focus({ preventScroll: true });
      drive.current?.hold(true);
      event.currentTarget.setPointerCapture(pointer);
      held.current = { x, y, moved: false, pointer, grip };
      return true;
    },
    move: (event: PointerEvent<HTMLDivElement>): boolean => {
      const press = held.current;
      const { clientX: x, clientY: y } = event;
      // A mouse over a row says what a press there does.
      if (press === null && here && event.pointerType === 'mouse' && event.buttons === 0) {
        const over = onMark(event.target) ? null : moves.over(sightThrough(drive, x, y));
        event.currentTarget.dataset.row = over ?? '';
      }
      if (press === null || event.pointerId !== press.pointer) return false;
      if (!press.moved && Math.hypot(x - press.x, y - press.y) > DRAG_PX) press.moved = true;
      if (!press.moved) return true;
      const scale = pointerScaleAt(drive.current, x, y, event.pointerType !== 'mouse');
      moves.dragTo(sightThrough(drive, x, y), scale);
      return true;
    },
    /** `true` when a drag ended here, or the press was on a mark; else it goes on as a tap. */
    up: (event: PointerEvent<HTMLDivElement>): boolean => {
      const press = held.current;
      if (press === null) return here && onMark(event.target);
      if (event.pointerId !== press.pointer) return true;
      letGo();
      moves.drop(press.moved);
      const { grip } = press;
      if (press.moved || grip === null) return press.moved;
      // A tap on an end puts one panel more there; one on the knob keeps the row in hand.
      if (grip === 'first' || grip === 'last') moves.toggleSpot(grip);
      return true;
    },
    cancel: (event?: PointerEvent<HTMLDivElement>) => {
      const press = held.current;
      if (press === null || (event !== undefined && event.pointerId !== press.pointer)) return;
      letGo();
      moves.drop(false);
    },
  };
}

/** Delete and Backspace take the row in hand away (G18); one pressed in a field or a panel is its own. */
function useRowKeys({ panels, measure }: Pick<StudioScreen, 'panels' | 'measure'>): void {
  const { here, row, rowMoves: moves } = panels;
  const deletes = here && row !== null && row.mode === 'row' && row.holds === null && !measure.on;
  useEffect(() => {
    if (!deletes) return;
    const onKey = (event: KeyboardEvent) => {
      const { target } = event;
      if (event.defaultPrevented || typesText(keyFieldOf(target)) || keysOwnedAt(target)) return;
      if (event.key !== 'Delete' && event.key !== 'Backspace') return;
      event.preventDefault();
      moves.deleteRow();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [deletes, moves]);
}

/**
 * What a press on the model drags: the thing picked in the Objects step (frame 10), the
 * row in hand in the Panels step, a part of the steel, or the wiring's strings and boxes. Each part
 * returns `true` when the press was one of theirs.
 */
export function useModelDrags(
  studio: StudioScreen,
  drive: RefObject<StudioDrive | null>,
  /** The wiring's marks, which know where a point of the house falls on the screen. */
  wiringMarks: RefObject<WiringMarksHandle | null>,
  /** Where the loupe stands for a finger that paints; `null` takes it away. */
  onAim: (at: { readonly x: number; readonly y: number } | null) => void,
) {
  const thing = useObjectsDrag(studio, drive);
  const row = useRowsDrag(studio, drive);
  const safety = useGroundDrag(studio, drive);
  const box = useBoxDrag(studio, drive);
  const leg = useSteelLegPress(studio, drive);
  const part = useSteelPartPress(studio, drive);
  const wiring = useWiringDrag(studio, drive, wiringMarks, onAim);
  useRowKeys(studio);
  return {
    wiringTap: wiring.tap,
    // While Measure runs nothing is taken in hand: Measure only looks.
    down: (event: PointerEvent<HTMLDivElement>) =>
      !studio.measure.on &&
      (safety.down(event) ||
        thing.down(event) ||
        row.down(event) ||
        box.down(event) ||
        leg.down(event) ||
        part.down(event) ||
        wiring.down(event)),
    move: (event: PointerEvent<HTMLDivElement>) =>
      safety.move(event) ||
      thing.move(event) ||
      row.move(event) ||
      box.move(event) ||
      leg.move(event) ||
      part.move(event) ||
      wiring.move(event),
    up: (event: PointerEvent<HTMLDivElement>) =>
      safety.up(event) ||
      thing.up(event) ||
      row.up(event) ||
      box.up(event) ||
      leg.up(event) ||
      part.up(event) ||
      wiring.up(event),
    cancel: (event?: PointerEvent<HTMLDivElement>) => {
      safety.cancel(event);
      thing.cancel(event);
      row.cancel(event);
      box.cancel(event);
      leg.cancel(event);
      part.cancel(event);
      wiring.cancel(event);
    },
  };
}
