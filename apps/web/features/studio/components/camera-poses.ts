'use client';
import type { GroundBox, StudioView } from '@raylinea/domain';
// biome-ignore lint/plugin: the web's three.js camera alone carries out its own poses; the phone opens the studio in its web view
import { sunViewFor, VIEW_TILT_3D, VIEW_TILT_LOWEST, VIEW_TILT_PANELS } from '@raylinea/domain';
import CameraControlsImpl from 'camera-controls';
import { MathUtils } from 'three';
import { dotMetres, fieldOfView, seenPerMetre } from './camera-limits';

/**
 * The studio camera's poses: the tilt and turn of each view, which hand does what in
 * it, and how far the camera stands to frame the ground it is asked to.
 */

const { ACTION } = CameraControlsImpl;
const RADIANS = MathUtils.DEG2RAD;
/** The ground a view frames around the pin where there is no picture to show at its own sharpness. */
const FRAME_RADIUS_M = 13;
/** How far round from the south the 3D view looks (its tilt is `VIEW_TILT_3D`). */
const TURN_3D_DEGREES = 18;
const TURN_3D = TURN_3D_DEGREES * RADIANS;

export type { GroundBox };

/** What the camera frames: a ground box, looked at `upM` above the ground (the open roof's top). */
export interface SceneFit extends GroundBox {
  readonly upM?: number;
  /** Past the Roof step the camera comes nearer, the aim up to the roof's top. */
  readonly near?: boolean;
  /** The Structure step: the camera comes as near as a bar of steel. */
  readonly steel?: boolean;
  /**
   * The Panels step's part at the foot: the roofs fill the room over it, each of their sides against
   * its own, because the picker and the card leave a low, wide room.
   */
  readonly close?: boolean;
  /**
   * How far under `upM` the lowest of the roofs framed has its top — in the Structure step, the
   * building's foot: seen from the side it shows lower.
   */
  readonly dropM?: number;
  /**
   * Each corner of those roofs, at its roof's top — in the Structure step at its foot too, and round
   * each row's panels: an upright window, which has no width to spare, fits them.
   */
  readonly tops?: readonly RoofTop[];
  /** The side it is looked at from, over the view's own pose: an inverter from before its wall. */
  readonly facing?: Facing;
}

/** How the camera stands to what it frames, in radians; `turn` is `null` where the person's own stays. */
export interface Facing {
  readonly turn: number | null;
  /** From straight down. */
  readonly tilt: number;
}

interface RoofTop {
  readonly east: number;
  readonly north: number;
  readonly upM: number;
}

/** Where the camera looks for a frame: the box's middle, `upM` above the ground; the pin with none. */
export function fitMiddle(fit: SceneFit | null) {
  if (fit === null) return { east: 0, north: 0, upM: 0 };
  return { east: (fit.west + fit.east) / 2, north: (fit.south + fit.north) / 2, upM: fit.upM ?? 0 };
}

/** How high a frame looks: half way down to the lowest roof, so all of them stand in the middle of the room. */
export const aimOf = (fit: SceneFit | null): number => (fit?.upM ?? 0) - (fit?.dropM ?? 0) / 2;

/** The room round the framed roofs, as a share of their size. */
const FIT_ROOM = 2;

/** The ground the view frames round a box of roofs: half its longer side, with room round it. */
export function fitSpread(fit: GroundBox): number {
  return (Math.max(fit.east - fit.west, fit.north - fit.south) / 2) * FIT_ROOM;
}

/** The least room round the roofs, as a share of their size, from as far as the camera may stand. */
const FIT_ROOM_LEAST = 1.15;

/**
 * The ground the camera's farthest stand frames round a box of roofs: every roof whole, with a
 * little room. The picture fills the view where it can; roofs that lie wider than its sharp
 * ground are still all shown, with the picture's edge in sight.
 */
export function fitSpreadLeast(fit: GroundBox): number {
  return (Math.max(fit.east - fit.west, fit.north - fit.south) / 2) * FIT_ROOM_LEAST;
}

/**
 * The camera's pose for each view: its tilt from straight down and its compass turn.
 */
const POSE: Record<StudioView, { readonly tilt: number; readonly turn: number }> = {
  top: { tilt: 0, turn: 0 },
  '3d': { tilt: VIEW_TILT_3D, turn: TURN_3D },
};

/**
 * Which hand does what in a view. The top view is a map: a drag pans and nothing tilts. In 3D a
 * drag turns and tilts the camera; on a phone two fingers pinch to zoom and drag to move the
 * view, as on every map — a view that only three fingers could move was one a person could not
 * move. Two fingers up or down together tilt it, and Space + drag moves it on a
 * desktop (`use-camera-hands.ts`). The library turns and tilts; a move and a pinch are the grip's own
 * (`camera-grip.ts`), which holds what is under the fingers.
 */
export function bindHands(rig: CameraControlsImpl, top: boolean): void {
  rig.mouseButtons.left = top ? ACTION.TRUCK : ACTION.ROTATE;
  rig.mouseButtons.right = ACTION.TRUCK;
  rig.mouseButtons.wheel = ACTION.DOLLY;
  rig.touches.one = top ? ACTION.TOUCH_TRUCK : ACTION.TOUCH_ROTATE;
  rig.touches.two = ACTION.TOUCH_TRUCK;
  rig.touches.three = ACTION.TOUCH_TRUCK;
  rig.minPolarAngle = 0;
  rig.maxPolarAngle = top ? 0 : VIEW_TILT_LOWEST;
  rig.azimuthRotateSpeed = top ? 0 : 1;
  // The library knows the press for a move and moves nothing itself.
  rig.truckSpeed = 0;
}

/** How far the camera stands to frame `radius` metres of ground in the room between the bars. */
export function fitDistance(
  size: { readonly width: number; readonly height: number },
  free: { readonly top: number; readonly bottom: number },
  radius: number = FRAME_RADIUS_M,
): number {
  const freeHeight = Math.max(1, size.height - free.top - free.bottom);
  const freeWidth = Math.max(1, size.width);
  const reach = radius / Math.tan((fieldOfView() / 2) * RADIANS);
  return Math.max(reach / (freeHeight / size.height), reach / (freeWidth / size.height));
}

/** The room round roofs that fill a low room, as a share of their size. */
const FIT_ROOM_CLOSE = 1.1;
/** A card that leaves hardly any room never sends the camera past the least useful view. */
const CLOSE_ROOM_PX = 144;

interface CloseRoom {
  readonly size: { readonly width: number; readonly height: number };
  readonly free: {
    readonly top: number;
    readonly bottom: number;
    readonly start: number;
    readonly end: number;
  };
}

/** The room between the roofs' corners and an upright window's sides, in CSS pixels. */
const TOPS_ROOM_PX = 12;

/** How far the camera stands for every one of these corners to lie in the room, as each is seen from there. */
function topsDistance(
  { size, free }: CloseRoom,
  fit: SceneFit,
  tops: readonly RoofTop[],
  turn: number,
  tilt: number,
): number {
  const { east, north, upM } = fitMiddle(fit);
  const perPixel = dotMetres(1, size.height);
  const half = (px: number) => (Math.max(CLOSE_ROOM_PX, px) / 2 - TOPS_ROOM_PX) * perPixel;
  const across = half(size.width - free.start - free.end);
  const along = half(size.height - free.top - free.bottom);
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  return Math.max(
    ...tops.map((top) => {
      const [x, y] = [top.east - east, top.north - north];
      const up = top.upM - upM + (fit.dropM ?? 0) / 2;
      const back = x * s - y * c;
      // Nearer the camera than the point looked at, a corner shows larger.
      const nearer = back * Math.sin(tilt) + up * Math.cos(tilt);
      const high = up * Math.sin(tilt) - back * Math.cos(tilt);
      return nearer + Math.max(Math.abs(x * c + y * s) / across, Math.abs(high) / along);
    }),
  );
}

const isUpright = ({ width, height }: CloseRoom['size']): boolean => height > width;

/**
 * Looking at the roofs from the south, a phone's view turns no farther than this either way, in degrees;
 * a wide window in the Structure step as far as a side, so a long site's long side can lie across it.
 */
const TURN_MOST = 45;
const TURN_MOST_WIDE = 90;
/** A wide window turns only for a view this much nearer or less than the nearest. */
const WIDE_TURN_GAIN = 1.05;

/**
 * The pose the 3D view opens at. In the Panels step an upright window looks down on the roofs' tops, turned
 * from the south just so far that they stand the largest in it: their own long side lies across it. In
 * the Structure step any window does (owner ruling, round 9): a wide one too, so the whole steel of a
 * long site stands near enough that the picture still lies under it, as a card frames it from that turn.
 */
export function poseOf(view: StudioView, room: CloseRoom, fit: SceneFit | null) {
  if (view !== 'top' && fit?.facing !== undefined) {
    return { tilt: fit.facing.tilt, turn: fit.facing.turn ?? POSE[view].turn };
  }
  const tops = fit?.tops ?? [];
  const upright = isUpright(room.size);
  if (view === 'top' || fit === null || tops.length === 0 || (!upright && fit.steel !== true)) {
    return POSE[view];
  }
  // The steel stands under the panels: from as steep as the Panels step looks, a phone sees no bar of it.
  const tilt = fit.steel === true ? VIEW_TILT_3D : VIEW_TILT_PANELS;
  const most = upright ? TURN_MOST : TURN_MOST_WIDE;
  const turns = Array.from({ length: 2 * most + 1 }, (_, i) => (i - most) * RADIANS);
  const far = turns.map((turn) => topsDistance(room, fit, tops, turn, tilt));
  const least = Math.min(...far);
  if (upright) return { tilt, turn: turns[far.indexOf(least)] ?? TURN_3D };
  // A wide window keeps the usual turn unless another brings the steel clearly nearer: a house as wide
  // as it is deep opens as every other step's 3D does.
  const near = turns
    .map((turn, i) => ({ turn, far: far[i] ?? Number.POSITIVE_INFINITY }))
    .filter((one) => one.far <= least * WIDE_TURN_GAIN)
    .sort((a, b) => Math.abs(a.turn - TURN_3D) - Math.abs(b.turn - TURN_3D));
  return { tilt, turn: near[0]?.turn ?? TURN_3D };
}

/**
 * What of its pose a frame takes: all of it at a new view (`poses`), else none — the person's own turn
 * and tilt stay (`turn: null`) — but for a frame looked at from its own side, which takes that side's.
 */
export function poseTaken(
  view: StudioView,
  pose: { readonly tilt: number; readonly turn: number },
  fit: SceneFit | null,
  poses: boolean,
  tilt: number,
): Facing {
  if (poses) return pose;
  return (view === 'top' ? undefined : fit?.facing) ?? { tilt, turn: null };
}

/**
 * How far the camera stands for the roofs to fill the room the bars leave free (`SceneFit.close`),
 * turned by `turn` from north up and tilted by `tilt`: tilted, the ground's depth shows shorter, and a
 * lower roof stands under the top one. The Structure step's whole building, walls and steel, is fitted
 * corner by corner in any window: a box seen from the side would cut its walls.
 */
export function closeDistance(room: CloseRoom, fit: SceneFit, turn: number, tilt: number): number {
  const { size, free } = room;
  if (fit.tops !== undefined && (isUpright(size) || fit.steel === true)) {
    return topsDistance(room, fit, fit.tops, turn, tilt);
  }
  const [east, north] = [fit.east - fit.west, fit.north - fit.south];
  const [c, s] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))];
  const across = east * c + north * s;
  const deep = (east * s + north * c) * Math.cos(tilt) + (fit.dropM ?? 0) * Math.sin(tilt);
  const freeHeight = Math.max(CLOSE_ROOM_PX, size.height - free.top - free.bottom);
  const freeWidth = Math.max(CLOSE_ROOM_PX, size.width - free.start - free.end);
  const perMetre = Math.max(deep / freeHeight, across / freeWidth);
  const shown = (perMetre * size.height * FIT_ROOM_CLOSE) / 2;
  return shown / Math.tan((fieldOfView() / 2) * RADIANS);
}

/** Where the day's path stands, which the sun's view frames. */
export interface SunFrame {
  readonly east: number;
  readonly north: number;
  /** What stands on the roofs is looked at, as in the Panels step; else the whole house, from the ground. */
  readonly onRoofs: boolean;
  /** The height of the roofs' top. */
  readonly roofsUpM: number;
  /** The ground each way from the middle a view of the roofs holds, and one of the whole house (`sunHoldOf`). */
  readonly roofsHoldM: number;
  readonly holdM: number;
  /** The noon sun's compass bearing and height, in degrees. */
  readonly noonAzimuthDegrees: number;
  readonly noonElevationDegrees: number;
}

/** The most room the sun's view gives a small house: a street's width round it. */
const SUN_HOLD_M = 30;

/**
 * The ground the sun's view holds round the roofs: every roof whole, and a small house a street's
 * width of room round it for its shadows; before a roof, a street round the pin.
 */
export function sunHoldOf(fit: GroundBox | null): number {
  if (fit === null) return SUN_HOLD_M;
  return Math.max(fitSpreadLeast(fit), Math.min(fitSpread(fit), SUN_HOLD_M));
}

/**
 * The sun's view: its pose — how far off, the point it looks at, its tilt
 * and its turn — and the day's path's radius drawn for it, worked by `domain` for this window.
 */
export function sunViewIn(
  frame: SunFrame,
  size: { readonly width: number; readonly height: number },
  free: { readonly top: number; readonly bottom: number },
  clear: GroundBox | null,
) {
  const { onRoofs } = frame;
  const roofs = { upM: frame.roofsUpM, holdM: frame.roofsHoldM };
  return sunViewFor(
    {
      middle: { east: frame.east, north: frame.north },
      ...(onRoofs ? roofs : { upM: 0, holdM: frame.holdM }),
      onRoofs,
      upright: size.height > size.width,
      noon: {
        azimuthDegrees: frame.noonAzimuthDegrees,
        elevationDegrees: frame.noonElevationDegrees,
      },
      spread: seenPerMetre(size, free),
      clear,
    },
    roofs,
  );
}
