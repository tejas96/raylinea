'use client';
import type { StudioScreen } from '@raylinea/data/react';
import { type PointerEvent, type RefObject, useRef } from 'react';
import type { StudioDrive } from '../components/camera-drive';
import { type Finger, replayDown } from './finger-replay';
import { sightThrough } from './map-sights';

/** A drag that takes ground or rows, never the map, by mouse or by finger. */

/** A press that moves less than this, in CSS pixels, is a tap. */
const BOX_PX = 8;

/**
 * While a lifeline, an area kept free or an area for more panels is put on the roof, a press draws it
 * from where it goes down to where it is let go; the camera holds still. Each part returns `true` when
 * the press was its.
 */
export function useGroundDrag(
  { panels }: Pick<StudioScreen, 'panels'>,
  drive: RefObject<StudioDrive | null>,
) {
  const held = useRef<Finger | null>(null);
  const { draw, add, safetyMoves, addMoves } = panels;
  const adds = add?.what === 'area';
  const moves = adds
    ? { down: addMoves.areaDown, to: addMoves.areaTo, up: addMoves.areaUp }
    : { down: safetyMoves.drawDown, to: safetyMoves.drawTo, up: safetyMoves.drawUp };
  const letGo = (keeps: boolean) => {
    held.current = null;
    drive.current?.hold(false);
    moves.up(keeps);
  };
  return {
    down: (event: PointerEvent<HTMLDivElement>): boolean => {
      if ((draw === null && !adds) || event.button !== 0) return false;
      const { clientX: x, clientY: y, pointerId } = event;
      // The first finger given again to the camera is the camera's alone.
      if (!event.nativeEvent.isTrusted) return false;
      // A second finger is the map's: what the first one draws goes, and both pinch.
      if (held.current !== null) {
        const first = held.current;
        letGo(false);
        replayDown(first);
        return false;
      }
      if (!event.isPrimary || !moves.down(sightThrough(drive, x, y))) return false;
      event.preventDefault();
      drive.current?.hold(true);
      event.currentTarget.setPointerCapture(pointerId);
      held.current = { id: pointerId, target: event.target, x, y };
      return true;
    },
    move: (event: PointerEvent<HTMLDivElement>): boolean => {
      if (held.current?.id !== event.pointerId) return false;
      held.current = { ...held.current, x: event.clientX, y: event.clientY };
      moves.to(sightThrough(drive, event.clientX, event.clientY));
      return true;
    },
    up: (event: PointerEvent<HTMLDivElement>): boolean => {
      if (held.current?.id !== event.pointerId) return false;
      letGo(true);
      return true;
    },
    cancel: (event?: PointerEvent<HTMLDivElement>) => {
      if (held.current !== null && (event === undefined || event.pointerId === held.current.id)) {
        letGo(false);
      }
    },
  };
}

interface BoxHeld {
  readonly pointer: number;
  readonly x: number;
  readonly y: number;
  /** The finger as it is now, for the camera to take over. */
  readonly finger: Finger;
  /** The box on the page: drawn straight on it, so nothing else is drawn again as it grows. */
  readonly box: HTMLElement;
}

/** The box between where the press went down and where it is now. */
const boxOf = ({ x, y }: BoxHeld, event: PointerEvent<HTMLDivElement>) => ({
  left: Math.min(x, event.clientX),
  top: Math.min(y, event.clientY),
  right: Math.max(x, event.clientX),
  bottom: Math.max(y, event.clientY),
});

/**
 * While several rows are picked, a press beside them draws a box on the screen, and its release picks the
 * rows under it; a second finger is the map's. A press that never moves is a tap.
 */
export function useBoxDrag(
  { panels }: Pick<StudioScreen, 'panels'>,
  drive: RefObject<StudioDrive | null>,
) {
  const held = useRef<BoxHeld | null>(null);
  const { picking, rowMoves } = panels;
  const letGo = () => {
    held.current?.box.remove();
    held.current = null;
    drive.current?.hold(false);
  };
  return {
    down: (event: PointerEvent<HTMLDivElement>): boolean => {
      if (!picking || event.button !== 0 || !event.nativeEvent.isTrusted) return false;
      if (held.current !== null) {
        const { finger } = held.current;
        letGo();
        replayDown(finger);
        return false;
      }
      if (!event.isPrimary) return false;
      event.preventDefault();
      drive.current?.hold(true);
      event.currentTarget.setPointerCapture(event.pointerId);
      const box = document.createElement('div');
      box.className = 'hg-studio-box';
      event.currentTarget.append(box);
      const { pointerId: pointer, clientX: x, clientY: y, target } = event;
      held.current = { pointer, x, y, finger: { id: pointer, target, x, y }, box };
      return true;
    },
    move: (event: PointerEvent<HTMLDivElement>): boolean => {
      const now = held.current;
      if (now === null || now.pointer !== event.pointerId) return false;
      held.current = { ...now, finger: { ...now.finger, x: event.clientX, y: event.clientY } };
      const { left, top, right, bottom } = boxOf(now, event);
      const page = event.currentTarget.getBoundingClientRect();
      Object.assign(now.box.style, {
        insetInlineStart: `${left - page.left}px`,
        insetBlockStart: `${top - page.top}px`,
        inlineSize: `${right - left}px`,
        blockSize: `${bottom - top}px`,
      });
      return true;
    },
    /** `true` when a box ended here; else the press goes on as a tap. */
    up: (event: PointerEvent<HTMLDivElement>): boolean => {
      const now = held.current;
      if (now === null || now.pointer !== event.pointerId) return false;
      const { left, top, right, bottom } = boxOf(now, event);
      letGo();
      if (Math.hypot(right - left, bottom - top) <= BOX_PX) return false;
      const corners = [
        [left, top],
        [right, top],
        [right, bottom],
        [left, bottom],
      ] as const;
      rowMoves.pickBox(corners.map(([x, y]) => sightThrough(drive, x, y)));
      return true;
    },
    cancel: (event?: PointerEvent<HTMLDivElement>) => {
      const now = held.current;
      if (now !== null && (event === undefined || event.pointerId === now.pointer)) letGo();
    },
  };
}
