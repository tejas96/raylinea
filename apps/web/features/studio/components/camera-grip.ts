'use client';
import type { GroundPoint, ModelPoint, ModelView, ViewPin, ViewStand } from '@raylinea/domain';
// biome-ignore lint/plugin: the web's three.js camera alone carries out its own grip; the phone opens the studio in its web view
import { eyeOf, pinnedView, pinOf } from '@raylinea/domain';
import type CameraControlsImpl from 'camera-controls';
import { Spherical, Vector3 } from 'three';
import { inFlight } from './camera-fade';
import { clearWay, roomRound } from './camera-floor';
import { groundPerPixel } from './camera-limits';
import { rigView } from './camera-moves';
import { type GripParts, levelAt, middleAt, offFrom, pointAt, viewNow } from './camera-point';
import { worldPointAt } from './scene-point';

/**
 * The person's grip on the camera: the point they press or point at is pinned to its
 * place on the screen, and the library's own turn, tilt and zoom go round it, each drawn frame after
 * its ease — so nothing slides. A move carries the point along its own level. At rest the camera
 * looks at what stands in the middle of the view, which moves nothing on the screen.
 */

/** A wall this near is not looked at: the point the camera had stays. */
const NEAREST_SEAT_M = 0.5;
/** A wheel that goes on this near, in CSS pixels, still points at the same thing. */
const SAME_PLACE_PX = 8;

const going = new Spherical();

/** A way over the ground, to the right and up a screen turned by `turn`. */
function alongScreen(turn: number, right: number, ahead: number): GroundPoint {
  const [s, c] = [Math.sin(turn), Math.cos(turn)];
  return { east: right * c - ahead * s, north: right * s + ahead * c };
}

const standOf = ({ distance, tilt, turn }: ModelView): ViewStand => ({ distance, tilt, turn });

/** The library's own ease has come to its end. */
function settled(rig: CameraControlsImpl): boolean {
  const { radius, phi, theta } = rig.getSpherical(going, true);
  return radius === rig.distance && phi === rig.polarAngle && theta === rig.azimuthAngle;
}

export class CameraGrip {
  parts: () => GripParts | null = () => null;
  private pin: ViewPin | null = null;
  private pressed = { x: 0, y: 0 };
  /** How far the pinned point shows from where it was pressed: a move keeps it that far. */
  private off = { x: 0, y: 0 };
  /** A finger or a button is down: the pin stays though the camera rests. */
  private held = false;
  /** Where the camera last stood clear of our house. */
  private clear: ViewStand | null = null;
  /** A zoom out of a corner is on its way through the house to a clear place: nothing stops it. */
  private leaving = false;

  /** The point held, for the limits that count to it. */
  get pinned(): ViewPin | null {
    return this.pin;
  }

  /** A press: a flight stops where it is, and the thing under it is pinned; `round`: to turn round it. */
  press(x: number, y: number, round: boolean): void {
    const now = this.parts();
    if (now === null) return;
    const { rig } = now;
    this.held = true;
    void rig.rotateTo(rig.azimuthAngle, rig.polarAngle, false);
    void rig.dollyTo(rig.distance, false);
    const { x: east, y: up, z: south } = rig.getTarget(new Vector3(), false);
    void rig.moveTo(east, up, south, false);
    this.pinAt(now, x, y, round);
  }

  /** The last finger or button left the map. */
  release(): void {
    this.held = false;
  }

  /** Another hand takes the camera: a frame flown to, an opening view. */
  letGo = (): void => {
    this.pin = null;
    this.clear = null;
    this.leaving = false;
  };

  /** A zoom about a point of the page, `factor` times as far. `false` at a limit: nothing moved. */
  zoomAt(x: number, y: number, factor: number): boolean {
    const now = this.parts();
    if (now === null) return false;
    const elsewhere = Math.hypot(x - this.pressed.x, y - this.pressed.y) > SAME_PLACE_PX;
    if (this.pin === null || elsewhere) this.pinAt(now, x, y, false);
    return this.zoom(now, factor);
  }

  /** Two fingers on the pinned point: `factor` times as far at once, as they go. */
  pinch(factor: number): void {
    const now = this.parts();
    if (now !== null && this.pin !== null) this.zoom({ ...now, still: true }, factor);
  }

  /** A zoom about what stands in the middle of the view. */
  zoomMiddle(factor: number): boolean {
    const now = this.parts();
    if (now === null) return false;
    if (this.pin === null) this.hold(now, middleAt(now));
    return this.zoom(now, factor);
  }

  /** The pinned point carried along its level to a point of the page, as far as the map goes. */
  carry(x: number, y: number): void {
    const now = this.parts();
    if (now === null || !this.held) return;
    // A key or a frame let the point go under the hand: what lies under it now is held.
    if (this.pin === null) {
      this.pinAt(now, x, y, false);
      return;
    }
    // A pinch changed the distance since the last frame: the page is read from where the camera stands now.
    this.place(now, this.pin);
    const { point } = this.pin;
    const to = levelAt(now, x + this.off.x, y + this.off.y, point.up);
    if (to !== null) this.shift(now, { east: point.east - to.east, north: point.north - to.north });
    else this.carryFar(now, x, y);
    this.pressed = { x, y };
  }

  /** A point at the horizon is not carried to the hand: the map goes as far as the hand does where the camera looks. */
  private carryFar(now: GripParts, x: number, y: number): void {
    const { rig, map } = now;
    const metres = groundPerPixel(rig.distance, map.clientHeight);
    const by = alongScreen(rig.azimuthAngle, this.pressed.x - x, y - this.pressed.y);
    this.shift(now, { east: by.east * metres, north: by.north * metres });
    if (this.pin !== null) this.place(now, this.pin);
    this.pinAt(now, x, y, false);
  }

  /** The camera moved over the map: metres to the right and up the screen, along the ground. */
  moveBy(right: number, ahead: number): void {
    const now = this.parts();
    if (now === null) return;
    const { rig, still } = now;
    // Each step counts from where the last one is taking the camera: quick steps add up.
    const view = rigView(rig, this.pin);
    this.letGo();
    const to = this.wayTo(now, view, alongScreen(view.turn, right, ahead));
    if (to !== undefined) void rig.moveTo(to.target.east, to.target.up, -to.target.north, !still);
  }

  /**
   * Each drawn frame, after the library's ease: the camera placed so the pinned point keeps its
   * place, never in our own house. At rest with nothing held, the pin is let go.
   */
  follow(): void {
    const now = this.parts();
    if (now === null) return;
    if (this.pin === null) this.riseOut(now);
    if (this.pin === null) return;
    this.place(now, this.pin);
    if (this.held || !settled(now.rig)) return;
    this.rest(now);
  }

  /** The camera where the pinned point keeps its place, for the distance, tilt and turn it has now. */
  private place(now: GripParts, pin: ViewPin): void {
    const { rig, camera } = now;
    const to = standOf(viewNow(rig));
    const stand = now.flat ? to : this.keepClear(now, pin, to);
    const view = this.onMapFlat(now, pinnedView(pin, stand));
    const eye = eyeOf(view);
    void rig.moveTo(view.target.east, view.target.up, -view.target.north, false);
    camera.position.set(eye.east, eye.up, -eye.north);
    // The library turned the camera as far as the hand asked; stopped at a wall, it looks as it stands.
    if (stand !== to) camera.lookAt(view.target.east, view.target.up, -view.target.north);
    camera.updateMatrixWorld();
  }

  /** A roof raised over a camera at rest lifts it out, once. */
  private riseOut(now: GripParts): void {
    const { rig, pointing, flat } = now;
    const view = viewNow(rig);
    if (flat || inFlight(rig) || !clearWay.inside(eyeOf(view), pointing)) return;
    this.hold(now, view.target);
    if (this.pin === null || !this.leave(now, this.pin, standOf(view))) this.letGo();
  }

  /** How near the camera something may stand now, for its near plane: `far` with nothing nearer. */
  roomRound(far: number): number {
    const now = this.parts();
    if (now === null || now.flat) return far;
    return roomRound(worldPointAt(now.camera.position), far, now.pointing);
  }

  private pinAt(now: GripParts, x: number, y: number, round: boolean): void {
    this.pressed = { x, y };
    const point = pointAt(now, x, y, round) ?? middleAt(now);
    this.off = offFrom(now, x, y, point);
    this.hold(now, point);
  }

  private hold({ rig }: GripParts, point: ModelPoint): void {
    const view = viewNow(rig);
    this.pin = pinOf(view, point);
    this.clear = standOf(view);
  }

  private zoom({ rig, framing, still }: GripParts, factor: number): boolean {
    framing.limit(rig);
    const from = rig.getSpherical(going, true).radius;
    const to = Math.min(rig.maxDistance, Math.max(rig.minDistance, from * factor));
    if (to === from) return false;
    void rig.dollyTo(to, !still);
    return true;
  }

  /** The camera and the point it looks at moved along the ground; the pinned point stays where it is. */
  private shift(now: GripParts, by: GroundPoint): void {
    const { rig } = now;
    const { pin } = this;
    const to = pin === null ? undefined : this.wayTo(now, viewNow(rig), by);
    if (pin === null || to === undefined) return;
    this.pin = pinOf(to, pin.point);
    void rig.moveTo(to.target.east, to.target.up, -to.target.north, false);
  }

  /** The view moved along the ground, clear of our house all the way: at a wall it slides along it. */
  private wayTo(
    { rig, framing, flat, pointing }: GripParts,
    view: ModelView,
    by: GroundPoint,
  ): ModelView | undefined {
    const ways = [by, { ...by, north: 0 }, { ...by, east: 0 }].map(({ east, north }) => {
      const { target } = view;
      const at = framing.onMap(rig, target, {
        east: target.east + east,
        north: target.north + north,
      });
      return { ...view, target: { ...at, up: target.up } };
    });
    const from = eyeOf(view);
    return flat ? ways[0] : ways.find((each) => clearWay.walks(from, eyeOf(each), pointing));
  }

  /** In the top view the map's edge holds a zoom: the point slides rather than the edge show. */
  private onMapFlat({ rig, framing, flat }: GripParts, view: ModelView): ModelView {
    if (!flat || this.pin === null) return view;
    const at = framing.onMap(rig, null, view.target);
    if (at.east === view.target.east && at.north === view.target.north) return view;
    const held = { ...view, target: { ...at, up: view.target.up } };
    this.pin = pinOf(held, this.pin.point);
    return held;
  }

  private keepClear(now: GripParts, pin: ViewPin, to: ViewStand): ViewStand {
    const { rig, pointing } = now;
    const from = this.clear ?? to;
    const { radius, phi, theta } = rig.getSpherical(going, true);
    const end = { distance: radius, tilt: phi, turn: theta };
    this.leaving &&= !settled(rig);
    if (this.leaving) {
      // A zoom that goes on while the camera leaves must end clear too.
      if (!clearWay.stands(eyeOf(pinnedView(pin, end)), pointing)) this.leave(now, pin, end);
      this.clear = to;
      return to;
    }
    const stand = clearWay.step(pin, from, to, pointing);
    this.clear = stand;
    const { distance, tilt, turn } = stand;
    if (turn === to.turn && tilt === to.tilt && distance === to.distance) return to;
    const held = radius > from.distance && distance <= from.distance;
    if (held && this.leave(now, pin, { ...to, distance: radius })) return to;
    void rig.rotateTo(turn, tilt, false);
    void rig.dollyTo(distance, false);
    return stand;
  }

  /** A zoom out of a corner flown to the nearest clear place. `false` where there is none. */
  private leave({ rig, pointing, still }: GripParts, pin: ViewPin, asked: ViewStand): boolean {
    const out = clearWay.wayOut(pin, asked, rig.maxDistance, pointing);
    if (out === null) return false;
    this.leaving = true;
    void rig.rotateTo(out.turn, out.tilt, !still);
    void rig.dollyTo(out.distance, !still);
    return true;
  }

  /** The camera rests: it looks at what stands in the middle, from where it stands. */
  private rest(now: GripParts): void {
    const { rig, framing } = now;
    const view = viewNow(rig);
    const at = middleAt(now);
    const eye = eyeOf(view);
    const far = Math.hypot(at.east - eye.east, at.north - eye.north, at.up - eye.up);
    this.letGo();
    if (far >= NEAREST_SEAT_M) framing.seat(rig, at, far);
  }
}
