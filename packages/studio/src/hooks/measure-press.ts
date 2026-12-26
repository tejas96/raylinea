'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { type PointerEvent, type RefObject, useRef } from 'react';
import type { StudioDrive } from '../components/camera-drive';
import { pointerScaleAt, pressMoved } from '../snap-reach';
import { sightThrough } from './map-sights';

/**
 * Measure's presses on the map (owner 2026-12-11, board B): a press on one of its points drags it,
 * the camera holding still, and only taps it while it moves less than a tap (the first closes the
 * shape); a mouse that only moves aims, for the live line; a tap adds the next
 * point, or closes the shape on its first. Every part returns `true` when the press was Measure's;
 * while Measure is off, none is.
 */
export function useMeasurePress(
  studio: Pick<StudioScreen, 'measure'>,
  drive: RefObject<StudioDrive | null>,
) {
  // The press on a point: its pointer, where it went down, and whether it has moved past a tap.
  const held = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const { on, moves } = studio.measure;
  // Where the press is on the ground, and how much ground a pixel takes there; `null` with no
  // camera yet, when the press is the page's.
  const at = (event: PointerEvent<HTMLDivElement>) => {
    const { clientX: x, clientY: y } = event;
    const scale = pointerScaleAt(drive.current, x, y, event.pointerType !== 'mouse');
    return scale === undefined ? null : { sight: sightThrough(drive, x, y), scale };
  };
  const letGo = () => {
    held.current = null;
    drive.current?.hold(false);
  };
  return {
    down: (event: PointerEvent<HTMLDivElement>): boolean => {
      if (!on || !event.nativeEvent.isTrusted || event.button !== 0 || !event.isPrimary)
        return false;
      const press = at(event);
      if (press === null || !moves.grab(press.sight, press.scale)) return false;
      // Before the camera hears the press: it holds still, and the holder keeps the pointer.
      drive.current?.hold(true);
      event.currentTarget.setPointerCapture(event.pointerId);
      held.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
      return true;
    },
    move: (event: PointerEvent<HTMLDivElement>): boolean => {
      const press = on ? at(event) : null;
      if (press === null) return false;
      const hold = held.current;
      if (hold?.id === event.pointerId) {
        hold.moved ||= pressMoved(hold, event);
        if (hold.moved) moves.dragTo(press.sight, press.scale);
        return true;
      }
      if (event.pointerType === 'mouse' && event.buttons === 0)
        moves.hoverAt(press.sight, press.scale);
      return false;
    },
    up: (event: PointerEvent<HTMLDivElement>): boolean => {
      const hold = held.current;
      if (hold?.id !== event.pointerId) return false;
      letGo();
      moves.drop();
      // A press that never moved is a tap on the point: on the first, it closes the shape.
      const press = hold.moved ? null : at(event);
      if (press !== null) moves.tapAt(press.sight, press.scale);
      return true;
    },
    /** A tap that is no drag: Measure's own while it runs, the roof's and the things' never. */
    tap: (event: PointerEvent<HTMLDivElement>): boolean => {
      const press = on ? at(event) : null;
      // A tap with no camera yet is still Measure's: it places nothing.
      return on && (press === null || moves.tapAt(press.sight, press.scale));
    },
    cancel: () => {
      if (held.current === null) return;
      letGo();
      moves.drop();
    },
    leave: (event: PointerEvent<HTMLDivElement>) => {
      const press = on && event.pointerType === 'mouse' ? at(event) : null;
      if (press !== null) moves.hoverAt(null, press.scale);
    },
  };
}

/**
 * A key while Measure runs (owner 2026-12-11): Backspace or Delete takes the last point off, Esc
 * closes Measure; the roof's and the design's keys wait, as its tools do.
 */
export function measureKey(event: KeyboardEvent, studio: StudioScreen, typing: boolean): void {
  if (typing || event.defaultPrevented) return;
  if (event.key === 'Backspace' || event.key === 'Delete') {
    event.preventDefault();
    studio.measure.moves.undo();
  }
  if (event.key === 'Escape' && studio.moves.back()) event.preventDefault();
}
