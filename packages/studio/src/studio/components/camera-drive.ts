import type { GroundPoint } from '@raylinea/domain';
import type CameraControlsImpl from 'camera-controls';
import { type PerspectiveCamera, Spherical } from 'three';
import { type CameraEnd, cameraEnd } from './camera-fade';
import type { CameraGrip } from './camera-grip';
import { groundPerPixel } from './camera-limits';
import { onLevel } from './camera-point';

/** What the page's own controls ask of the camera: the zoom buttons, the compass and the keys. */
export interface StudioDrive {
  zoomIn(): void;
  zoomOut(): void;
  /** Every roof in view again, as the view opened. */
  whole(): void;
  /** One arrow key's move: `east` and `north` are each -1, 0 or 1. */
  nudge(east: number, north: number): void;
  /**
   * Where a point of the page, in client pixels, falls on the level `height` metres above the
   * ground: the pointer cast onto the ground, in the top view and in 3D. `null` past the horizon.
   */
  groundAt(clientX: number, clientY: number, height: number): GroundPoint | null;
  /** While a finger aims a corner, the map holds still under it. */
  hold(still: boolean): void;
  /** The map's middle on the page, in client pixels: where a phone's copy waits to be placed. */
  middle(): { readonly x: number; readonly y: number };
  /**
   * The scene round a point of the page, drawn again into `into` at its own size: `span` CSS
   * pixels of the page across the whole of it. The loupe's picture — drawn for it, sharper than
   * the screen under the finger, never copied off the screen.
   */
  drawRound(clientX: number, clientY: number, span: number, into: HTMLCanvasElement): void;
  /** The view's middle to a point of the model, and two steps nearer: close pins part (L32). */
  zoomInOn(at: { readonly east: number; readonly north: number; readonly height: number }): void;
  /** The top view: everything lies flat on the ground there, the things too. */
  readonly flat: boolean;
  /** The camera is still on its way to where it was sent. */
  flying(): boolean;
}

/** Each press of Zoom in or Zoom out moves the camera this many times nearer or farther. */
const ZOOM_STEP = 1.6;
/** Each arrow key moves the map this share of the window. */
const ARROW_SHARE = 0.15;

/** What the page's controls move: the rig, its camera and canvas, and the rig's own acts. */
interface DriveParts {
  readonly rig: () => CameraControlsImpl | null;
  readonly grip: CameraGrip;
  readonly camera: PerspectiveCamera;
  readonly map: HTMLCanvasElement;
  readonly size: { readonly width: number; readonly height: number };
  readonly still: boolean;
  readonly invalidate: () => void;
  /** Under Reduce Motion a move that jumped the view fades it in (`camera-fade.ts`). */
  readonly fadeIfMoved: (rig: CameraControlsImpl, before: CameraEnd) => void;
  /** Each of these is the person's own move: loading leaves the view where it takes it. */
  readonly touched: () => void;
  readonly flying: () => boolean;
  readonly hold: (holding: boolean) => void;
  readonly whole: () => void;
  /** The loupe's picture of the scene round a square of the canvas, in its pixels. */
  readonly drawRound: (
    square: { readonly left: number; readonly top: number; readonly side: number },
    into: HTMLCanvasElement,
  ) => void;
  /** The top view: everything lies flat on the ground there. */
  readonly flat: boolean;
}

/** The page's own controls on the camera: each moves it as a gesture would, inside its limits. */
export function driveOf(parts: DriveParts): StudioDrive {
  const { grip, camera, map, size, still, fadeIfMoved, touched } = parts;
  const going = new Spherical();
  const zoomBy = (factor: number) => {
    const rig = parts.rig();
    if (rig === null) return;
    touched();
    const before = cameraEnd(rig);
    // Each press counts from where the last one is taking the camera: quick presses add up.
    if (grip.zoomMiddle(factor)) parts.invalidate();
    fadeIfMoved(rig, before);
  };
  return {
    flat: parts.flat,
    flying: parts.flying,
    zoomIn: () => zoomBy(1 / ZOOM_STEP),
    zoomOut: () => zoomBy(ZOOM_STEP),
    nudge: (east, north) => {
      const rig = parts.rig();
      if (rig === null) return;
      touched();
      const across = groundPerPixel(rig.distance, size.height) * size.width * ARROW_SHARE;
      const before = cameraEnd(rig);
      grip.moveBy(east * across, north * across);
      parts.invalidate();
      fadeIfMoved(rig, before);
    },
    groundAt: (clientX, clientY, height) => {
      const at = onLevel({ camera, map }, clientX, clientY, height);
      return at === null ? null : { east: at.east, north: at.north };
    },
    hold: parts.hold,
    whole: parts.whole,
    middle: () => {
      const box = map.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    },
    zoomInOn: (at) => {
      const rig = parts.rig();
      if (rig === null) return;
      touched();
      grip.letGo();
      const before = cameraEnd(rig);
      void rig.moveTo(at.east, at.height, -at.north, !still);
      void rig.dollyTo(rig.getSpherical(going, true).radius / (ZOOM_STEP * ZOOM_STEP), !still);
      fadeIfMoved(rig, before);
    },
    drawRound: (clientX, clientY, span, into) => {
      const box = map.getBoundingClientRect();
      const square = {
        left: clientX - box.left - span / 2,
        top: clientY - box.top - span / 2,
        side: span,
      };
      parts.drawRound(square, into);
    },
  };
}
