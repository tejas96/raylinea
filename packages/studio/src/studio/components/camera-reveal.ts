import type { CameraAsk, GroundBox } from '@raylinea/domain';
import type CameraControlsImpl from 'camera-controls';
import type { RefObject } from 'react';
import { type Camera, Plane, Raycaster, Vector2, Vector3 } from 'three';
import type { SceneFit } from './camera-poses';
import { sceneVectorAt } from './scene-point';

/** A new roof is kept this far inside the free part of the screen, in CSS pixels. */
const REVEAL_ROOM_PX = 24;
export const revealRoomPx = (): number => REVEAL_ROOM_PX;

/** What a close asks the camera to keep in view: the new roof's box, at its height. */
export interface Reveal {
  readonly on: object;
  readonly box: GroundBox;
  readonly upM: number;
  /**
   * More room the box keeps clear of, read as the camera moves: the tool columns at each side, and
   * a bar that stands over the box. None by default.
   */
  readonly room?: () => RevealRoom;
}

/** An ask for the camera, and what it is. */
export interface CameraAsked {
  readonly on: object;
  readonly kind: CameraAsk;
}

/** The ask the camera answers now; `on` is `null` while none stands. */
export interface CameraFrame {
  readonly on: object | null;
  readonly kind: CameraAsk;
  /** Brought into view by the smallest move, where it fits at this zoom. */
  readonly reveal: Reveal | null;
  /** What slides into the room where the view is the person's own; `null`: only the picture moves. */
  readonly slide: Reveal | null;
  /** The view given back as a card or a row is left. */
  readonly kept: FrameKept;
  /** Every roof, whatever the camera was last asked to see: the compass shows them again. */
  readonly house: SceneFit | null;
  /** The roof whose sheet is open: the height looked at is that roof's top; `null`: every roof's. */
  readonly sheet: number | null;
}

/** The room a reveal keeps clear at the screen's sides, at its foot and over the box, in CSS pixels. */
export interface RevealRoom {
  readonly left: number;
  readonly right: number;
  /** A panel at the foot the bars' own room does not count, from the screen's bottom. */
  readonly under: number;
  readonly over: number;
}

const ray = new Raycaster();

function groundAt(camera: Camera, size: Size, x: number, y: number, upM: number): Vector3 | null {
  const ndc = new Vector2((x / size.width) * 2 - 1, -(y / size.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  return ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -upM), new Vector3());
}

export interface Size {
  readonly width: number;
  readonly height: number;
}

/** How far the view's middle stands off, or has still to glide, in CSS pixels: right and down. */
export interface MiddleShift {
  readonly across: number;
  readonly down: number;
}

const NO_SHIFT: MiddleShift = { across: 0, down: 0 };

/**
 * How far to move the camera's target so the new roof shows whole in the free part of the screen,
 * by the smallest move: nothing where it shows already; `null` where it cannot fit
 * at this zoom, and the view must go out to frame it, and where a part of it lies behind the camera. `ahead`: the view's middle still gliding as a
 * sheet slides in — the box is judged where it will stand, so the camera never moves for room the
 * glide gives anyway.
 */
export function revealShift(
  camera: Camera,
  size: Size,
  free: { readonly top: number; readonly bottom: number },
  reveal: Reveal,
  ahead: MiddleShift = NO_SHIFT,
  /** Whether a box too big for the room still slides: as much of it as shows enough (`slideTo`). */
  keepsZoom = false,
): Vector3 | null {
  const { box, upM } = reveal;
  const corners = [
    [box.west, box.south],
    [box.east, box.south],
    [box.east, box.north],
    [box.west, box.north],
  ].map(([east = 0, north = 0]) => new Vector3(east, upM, -north).project(camera));
  // A point behind the camera is mirrored onto the screen: it tells nothing.
  if (corners.some((at) => at.z > 1)) return null;
  // The lens moving its middle right or down moves the picture left or up by as much.
  const xs = corners.map((at) => ((at.x + 1) / 2) * size.width - ahead.across);
  const ys = corners.map((at) => ((1 - at.y) / 2) * size.height - ahead.down);
  const more = reveal.room?.() ?? { left: 0, right: 0, under: 0, over: 0 };
  const left = more.left + REVEAL_ROOM_PX;
  const right = size.width - more.right - REVEAL_ROOM_PX;
  const top = free.top + more.over + REVEAL_ROOM_PX;
  const bottom = size.height - Math.max(free.bottom, more.under) - REVEAL_ROOM_PX;
  const [minX, maxX, minY, maxY] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  if (!keepsZoom && (maxX - minX > right - left || maxY - minY > bottom - top)) return null;
  const sx = slideTo(minX, maxX, left, right);
  const sy = slideTo(minY, maxY, top, bottom);
  if (sx === 0 && sy === 0) return new Vector3();
  const middle = { x: size.width / 2, y: (top + bottom) / 2 };
  const from = groundAt(camera, size, middle.x, middle.y, upM);
  const to = groundAt(camera, size, middle.x + sx, middle.y + sy, upM);
  return from === null || to === null ? null : to.sub(from);
}

/** The move that brings the view's middle over a box, for one no smallest move can be read for. */
export function shiftOver(rig: CameraControlsImpl, { box, upM }: Reveal): Vector3 {
  const middle = sceneVectorAt((box.west + box.east) / 2, (box.south + box.north) / 2, upM);
  return middle.sub(rig.getTarget(new Vector3(), false));
}

/** Of a box longer than the room, this share of the room shows it before it must slide. */
const SHOWN_SHARE = 0.35;

/**
 * How far, in pixels, a span slides to lie in the room by the smallest move. One longer than the room
 * stays where enough of it shows, else its nearer end comes in so far.
 */
function slideTo(from: number, to: number, low: number, high: number): number {
  if (to - from <= high - low) return from < low ? from - low : to > high ? to - high : 0;
  const enough = (high - low) * SHOWN_SHARE;
  if (from > high - enough) return from - (high - enough);
  if (to < low + enough) return to - (low + enough);
  return 0;
}

/** The camera move that rides with the glide of the view's middle, as the way to leave it; `null`: none rides. */
export type Riding = RefObject<(() => void) | null>;

/**
 * A frame the person may leave with nothing done (the size card, the card that changes the steel):
 * `keep` is its ask, and where the camera stood as it came is kept; `back`, made as the card is left
 * (Esc, ×), puts the camera there again, so leaving the card leaves the map as it was.
 */
export interface FrameKept {
  readonly keep: object | null;
  readonly back: { readonly from: object } | null;
}
