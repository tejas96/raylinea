'use client';
import type { PointingLine, StudioPointing } from '@raylinea/data/react/studio';
import type { ModelPoint, ModelView, ScreenPoint } from '@raylinea/domain';
// biome-ignore lint/plugin: the web's three.js camera alone reads what it points at; the phone opens the studio in its web view
import { atHorizon, dotOf, eyeOf, movedAlong, sightAtHeight } from '@raylinea/domain';
import type CameraControlsImpl from 'camera-controls';
import { type PerspectiveCamera, Raycaster, Vector2, Vector3 } from 'three';
import type { CameraFraming } from './camera-framing';
import { worldPointAt } from './scene-point';

/** What lies under a point of the page, and in the middle of the view, for the camera's grip. */

/** What the grip works on now. */
export interface GripParts {
  readonly rig: CameraControlsImpl;
  readonly camera: PerspectiveCamera;
  readonly map: HTMLCanvasElement;
  readonly framing: CameraFraming;
  readonly pointing: StudioPointing;
  /** The top view: a map lies flat there, and nothing stands in the camera's way. */
  readonly flat: boolean;
  /** Reduce Motion: a zoom is set at once. */
  readonly still: boolean;
}

/** Where the camera stands and looks now, mid-ease or at rest. */
export function viewNow(rig: CameraControlsImpl): ModelView {
  return {
    target: worldPointAt(rig.getTarget(new Vector3(), false)),
    ...{ distance: rig.distance, tilt: rig.polarAngle, turn: rig.azimuthAngle },
  };
}

const caster = new Raycaster();

/** The point of a line from the camera as far ahead as `at`: a bar is picked from beside it. */
function onLine({ from, way }: PointingLine, at: ModelPoint): ModelPoint {
  const to = { east: at.east - from.east, north: at.north - from.north, up: at.up - from.up };
  return movedAlong(from, way, dotOf(to, way));
}

/** The line from the camera through a point of the page. */
function lineAt({ camera, map }: Pick<GripParts, 'camera' | 'map'>, x: number, y: number) {
  const box = map.getBoundingClientRect();
  const on = { x: x - box.left, y: y - box.top };
  camera.updateMatrixWorld();
  caster.setFromCamera(
    new Vector2((on.x / box.width) * 2 - 1, 1 - (on.y / box.height) * 2),
    camera,
  );
  const { origin, direction } = caster.ray;
  const way = { east: direction.x, north: -direction.z, up: direction.y };
  return { line: { from: worldPointAt(origin), way }, on };
}

/** Where a point shows on the map, in CSS pixels from its corner; `null` behind the camera. */
function shownOn({ camera, map }: Pick<GripParts, 'camera' | 'map'>) {
  const { width, height } = map.getBoundingClientRect();
  const seen = new Vector3();
  return (east: number, north: number, up: number): ScreenPoint | null => {
    seen.set(east, up, -north).project(camera);
    if (seen.z > 1) return null;
    return { x: ((seen.x + 1) / 2) * width, y: ((1 - seen.y) / 2) * height };
  };
}

/**
 * How far a point shows from a place on the page: a press on the sky holds the middle of the view.
 */
export function offFrom(now: GripParts, x: number, y: number, point: ModelPoint): ScreenPoint {
  const { left, top } = now.map.getBoundingClientRect();
  now.camera.updateMatrixWorld();
  const at = shownOn(now)(point.east, point.north, point.up);
  return at === null ? { x: 0, y: 0 } : { x: at.x + left - x, y: at.y + top - y };
}

/**
 * What a point of the page falls on: the place on it right there, or, to turn `round` a thing, the
 * thing's middle. `null` in the sky.
 */
export function pointAt(now: GripParts, x: number, y: number, round: boolean): ModelPoint | null {
  // Everything lies on the ground there (`StudioDrive.flat`).
  if (now.flat) return levelAt(now, x, y, 0);
  const { line, on } = lineAt(now, x, y);
  const met = now.pointing.pointedAt(line, shownOn(now), on);
  if (met === null) return null;
  return (round ? met.round : null) ?? onLine(line, met.at);
}

/** Where a point of the page falls on a level; `null` over the horizon. */
export function onLevel(
  seen: Pick<GripParts, 'camera' | 'map'>,
  x: number,
  y: number,
  up: number,
): ModelPoint | null {
  const { from, way } = lineAt(seen, x, y).line;
  return sightAtHeight(from, way, up);
}

/** The same, for a hand that carries the map: `null` at the horizon too, where a pixel is a street. */
export function levelAt(now: GripParts, x: number, y: number, up: number): ModelPoint | null {
  const at = onLevel(now, x, y, up);
  return at === null || atHorizon(worldPointAt(now.camera.position), at) ? null : at;
}

/** What stands in the middle of the view, on the line the camera looks along. */
export function middleAt(now: GripParts): ModelPoint {
  const { rig, pointing, flat } = now;
  const view = viewNow(rig);
  const { target, distance } = view;
  if (flat) return { ...target, up: 0 };
  const from = eyeOf(view);
  const way = {
    east: (target.east - from.east) / distance,
    north: (target.north - from.north) / distance,
    up: (target.up - from.up) / distance,
  };
  now.camera.updateMatrixWorld();
  const screenOf = shownOn(now);
  const on = screenOf(target.east, target.north, target.up);
  const met = on === null ? null : pointing.pointedAt({ from, way }, screenOf, on);
  return met === null ? target : onLine({ from, way }, met.at);
}
