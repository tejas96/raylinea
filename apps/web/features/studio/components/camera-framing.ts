'use client';
import type { GroundPoint, ModelPoint, StudioView, ViewPin } from '@raylinea/domain';
// biome-ignore lint/plugin: the web's three.js camera alone keeps its own limits; the phone opens the studio in its web view
import { farthestRound, frameHoldsAt, pinnedView } from '@raylinea/domain';
import type CameraControlsImpl from 'camera-controls';
import { type Box3, Spherical, Vector3 } from 'three';
import { type ClearGround, cameraHoldOf, lookRoom, reachOf, seenPerMetre } from './camera-limits';
import { worldPointAt } from './scene-point';

/** A tilt changed by less than this, in radians, keeps the camera's limits as they are. */
const TILT_STEP = 0.005;

/** What the camera's limits are worked from, as the rig last rendered. */
export interface FramingInputs {
  /** The picture's sharp ground: the camera never shows past it. `null`: the grid. */
  readonly clear: ClearGround | null;
  readonly metresPerPixel: number | null;
  readonly size: { readonly width: number; readonly height: number };
  readonly still: boolean;
  /**
   * The view, LiDAR and whether the ground plan's square holds the camera, which say how the
   * ground holds it (`cameraHoldOf`): the 3D view's ground fills it; the top view shows the whole
   * square at its farthest and stands still there; LiDAR's dark stage shows its whole ground and
   * looks anywhere on it.
   */
  readonly view: StudioView;
  readonly lidar: boolean;
  /** The ground plan's square holds the camera: only the ground plan opens on its wide picture. */
  readonly square: boolean;
  /** Past the Roof step the camera comes nearer, in the top view too. */
  readonly near: boolean;
  /** The Structure step: the camera comes to a bar of steel, whatever the picture's sharpness. */
  readonly steel: boolean;
}

/** Where a frame flies the camera to. */
export interface FrameTo {
  /** The limits never pull the camera nearer than this: it frames what it was flown to see. */
  readonly distance: number;
  /** How far off it flies to, inside its limits. */
  readonly going: number;
  readonly at: Vector3;
  readonly tilt: number;
  /** The compass turn it flies to; `null` keeps the person's. */
  readonly turn: number | null;
  readonly move: boolean;
}

const ROUND = 2 * Math.PI;

/** The same turn, counted from where the camera stands now: it never flies the long way round the house. */
const shortWay = (from: number, to: number | null): number =>
  to === null ? from : to + Math.round((from - to) / ROUND) * ROUND;

/** Whether a point of the scene (x east, z south) lies on the ground. */
const onGround = (clear: ClearGround, point: Vector3) =>
  point.x >= clear.west &&
  point.x <= clear.east &&
  -point.z >= clear.south &&
  -point.z <= clear.north;

/**
 * How far the studio's camera may come and go, and where it may look (`T-M05-002a`): the picture
 * holds it — out no farther than the picture fills the room the view shows at its tilt, looking
 * only where it stays on the picture; in no nearer than it stays sharp — and a frame it was flown
 * to is never pulled in or pushed off by them.
 */
export class CameraFraming {
  inputs: FramingInputs;
  /**
   * The bars' room the limits count on. While the view is the person's own it stays as it was at
   * their last press or move, or the last frame flown: a card that opens or closes never pulls the camera in or pushes it aside.
   */
  free: { readonly top: number; readonly bottom: number } = { top: 0, bottom: 0 };
  /** The height the camera last framed at: closing a sheet keeps the view where it is. */
  readonly lookUp = { current: 0 };
  /** The point the person holds: a zoom's limits count to it, and no edge cuts the turn round it. */
  pinned: () => ViewPin | null = () => null;
  /** The view is the person's own: where they stand is never pulled in or pushed off at rest. */
  own: () => boolean = () => false;
  private room: Box3 | null = null;
  /** The room was opened for a held point: once it is let go, the view eases back onto the picture. */
  private opened = false;
  /** The tilt the limits were last set for; `null` asks for them again. */
  private limitedAt: number | null = null;
  private framed = 0;
  /** The tilt the camera was flown to its frame at: tilted lower, the frame's distance is not kept. */
  private framedTilt = 0;
  private posedAt: Vector3 | null = null;
  /** Where the camera is going, read again for each limit and frame. */
  private readonly heading = new Spherical();

  constructor(inputs: FramingInputs) {
    this.inputs = inputs;
  }

  /** The tilt from straight down the camera is going to. */
  tiltOf(rig: CameraControlsImpl): number {
    return rig.getSpherical(this.heading, true).phi;
  }
  /** The compass turn the camera is going to: a frame asked as it still flies keeps it. */
  turnOf(rig: CameraControlsImpl): number {
    return rig.getSpherical(this.heading, true).theta;
  }

  /** How near and how far the camera may stand at a tilt, counted to the level it was framed at. */
  private reachAt(tilt: number): { readonly nearest: number; readonly farthest: number } {
    const { clear, metresPerPixel, size, view, lidar, square, near, steel } = this.inputs;
    const hold = cameraHoldOf(view, lidar, square);
    // In 3D every step comes as near: a roof's edge and a thing on it are looked at, not the picture.
    const close = near || view !== 'top';
    const reach = reachOf(clear, metresPerPixel, size, this.free, tilt, hold, close, steel);
    // A frame it was flown to holds while the view looks no lower than it did (`frameHoldsAt`).
    const framed = frameHoldsAt(tilt, this.framedTilt) ? this.framed : 0;
    return { nearest: reach.nearest, farthest: Math.max(reach.farthest, framed) };
  }

  /** The limits for where the camera is going, as the person's next zoom meets them. */
  limit(rig: CameraControlsImpl): void {
    this.limitFor(rig, this.tiltOf(rig));
  }

  /**
   * The camera's limits for this tilt: a new limit eases it in or out, never a snap of the view. The
   * nearest counts to the point held, or to what the camera looks at; the farthest to the level the
   * view was framed at, whatever the camera looks at now.
   */
  private limitFor(rig: CameraControlsImpl, tilt: number): void {
    this.limitedAt = tilt;
    const { nearest, farthest } = this.reachAt(tilt);
    const { radius: going, theta: turn } = rig.getSpherical(this.heading, true);
    const pin = this.pinned();
    const to = { distance: going, tilt, turn };
    const target = worldPointAt(rig.getTarget(new Vector3(), true));
    const view = pin === null ? { ...to, target } : pinnedView(pin, to);
    const level = { farthest, levelM: this.lookUp.current };
    const most = farthestRound(view, pin?.point ?? target, level) ?? Math.max(going, farthest);
    const least = pin === null ? nearest : nearest / pin.ahead;
    // At rest the person's own place stands, however near or far it is.
    const stays = pin === null && this.own();
    rig.maxDistance = stays ? Math.max(most, going) : most;
    // A press on something nearer than that never throws the camera back: it only comes no nearer.
    const near = stays || pin !== null ? Math.min(least, going) : least;
    rig.minDistance = Math.min(near, rig.maxDistance);
    const { still } = this.inputs;
    if (going > rig.maxDistance) void rig.dollyTo(rig.maxDistance, !still);
    if (going < rig.minDistance) void rig.dollyTo(rig.minDistance, !still);
  }

  /** The picture, the window or the bars changed: the limits and the room are worked afresh. */
  reset(rig: CameraControlsImpl): void {
    this.room = null;
    if (this.inputs.clear === null) rig.setBoundary();
    this.limitFor(rig, this.tiltOf(rig));
  }

  /**
   * The room the camera may look in from `going` off at `tilt`, round the point it was flown to.
   * Held `whole`, a point on the ground needs no room of its own — the view that keeps to the ground
   * still shows it, and at the farthest the view stands still in the ground's middle.
   */
  private roomFor(going: number, tilt: number): Box3 | null {
    const { clear, size, view, lidar, square } = this.inputs;
    const { free } = this;
    if (clear === null) return null;
    const hold = cameraHoldOf(view, lidar, square);
    const next = lookRoom(clear, seenPerMetre(size, free), going, tilt, hold);
    const posed = this.posedAt;
    if (posed === null || (hold === 'whole' && onGround(clear, posed))) return next;
    return next.expandByPoint(posed);
  }

  /**
   * The limits and the room for where the camera is going: while it flies in, the point it flies
   * to stays inside, though the room it leaves was too small to hold it. While a point is held the
   * room is open, so the turn goes round it; let go, a view past the picture's edge eases back.
   */
  keepIn(rig: CameraControlsImpl): void {
    const tilt = this.tiltOf(rig);
    if (this.pinned() !== null) {
      this.limitFor(rig, tilt);
      this.open(rig);
      return;
    }
    if (this.limitedAt === null || Math.abs(this.limitedAt - tilt) > TILT_STEP)
      this.limitFor(rig, tilt);
    const next = this.roomFor(rig.getSpherical(this.heading, true).radius, tilt);
    if (next === null || this.room?.equals(next)) return;
    this.room = next;
    rig.setBoundary(next);
    if (!this.opened) return;
    this.opened = false;
    const target = rig.getTarget(new Vector3(), true);
    if (next.containsPoint(target)) return;
    next.clampPoint(target, target);
    void rig.moveTo(target.x, target.y, target.z, !this.inputs.still);
  }

  private open(rig: CameraControlsImpl): void {
    if (this.opened) return;
    this.opened = true;
    this.room = null;
    rig.setBoundary();
  }

  /**
   * A move of the place looked at, as far as the window stays on the picture. One already past it is
   * never pulled back by the hand, only stopped from going farther: at rest it eases back (`keepIn`).
   * `from` null: kept on the picture at once, as the top view's zoom is.
   */
  onMap(rig: CameraControlsImpl, from: GroundPoint | null, to: GroundPoint): GroundPoint {
    const { radius, phi } = rig.getSpherical(this.heading, true);
    const room = this.roomFor(radius, phi);
    if (room === null) return to;
    if (from !== null) room.expandByPoint(new Vector3(from.east, 0, -from.north));
    const on = room.clampPoint(new Vector3(to.east, 0, -to.north), new Vector3());
    return { east: on.x, north: -on.z };
  }

  /** The camera looks at a point on the line it looks along, `far` off: nothing moves on the screen. */
  seat(rig: CameraControlsImpl, at: ModelPoint, far: number): void {
    this.open(rig);
    rig.minDistance = Math.min(rig.minDistance, far);
    rig.maxDistance = Math.max(rig.maxDistance, far);
    void rig.dollyTo(far, false);
    void rig.moveTo(at.east, at.up, -at.north, false);
    this.limitedAt = null;
  }

  /** Flies the camera to a frame, its limits and room set first, or the point is cut off. */
  flyTo(rig: CameraControlsImpl, to: FrameTo): void {
    this.framed = to.distance;
    this.framedTilt = to.tilt;
    this.posedAt = to.at;
    this.lookUp.current = to.at.y;
    const { nearest, farthest } = this.reachAt(to.tilt);
    this.limitedAt = to.tilt;
    this.opened = false;
    rig.maxDistance = farthest;
    rig.minDistance = Math.min(nearest, farthest);
    const going = Math.min(Math.max(to.going, rig.minDistance), rig.maxDistance);
    this.room = this.roomFor(going, to.tilt);
    if (this.room !== null) rig.setBoundary(this.room);
    void rig.dollyTo(going, to.move);
    void rig.moveTo(to.at.x, to.at.y, to.at.z, to.move);
    if (to.turn !== null || to.tilt !== this.tiltOf(rig))
      void rig.rotateTo(shortWay(this.turnOf(rig), to.turn), to.tilt, to.move);
  }
}
