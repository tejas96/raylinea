import { type CableSurfaces, cableSurfacesOf, outBy, times } from './cable-surfaces';
import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import type { OfferWork } from './panel-offers';
import type { PanelKind, PanelRow } from './panels';
import type { RoofScene } from './roof-scene';
import { roofSceneOf } from './roof-scene-build';
import { heightAt } from './site-grid';
import { layerAt, skylineAt, sunPassOf } from './site-skyline';
import { standsUnder } from './wiring-box-place';
import { plus } from './wiring-places';
import type { CableWall } from './wiring-shapes';
import type { PlacedThing } from './wiring-stand-size';
import { FRONT_M, floorOfHung, HANGS_M, type WallSun } from './wiring-wall-spots';

/**
 * The ground a wiring is laid on (`T-M05-006`): the design's walls, tops and shade, made ready once from
 * what the panel maths holds and read by every ask of the design.
 */
export interface WiringGround {
  readonly surfaces: CableSurfaces;
  readonly scene: RoofScene;
  /** What a place of a wall is like: its sun with the true shapes round it, and what stands before it. */
  readonly sunOn: (wall: CableWall, alongM: number, floorM: number) => WallSun;
  /** The hours of sun a day at a place that nothing hangs on, `upM` high; `roof` is the one it stands on. */
  readonly openSun: (at: GroundPoint, upM: number, roof: number | null) => number;
  /** The design with the rows of an ask on it. */
  readonly withRows: (rows: readonly PanelRow[], kinds: readonly PanelKind[]) => StudioDocument;
}

/** A sample of the year's sun is half an hour of one day of each month. */
const HOURS_A_SAMPLE = 0.5;
const DAYS = 12;
/** An inverter's face stands this far off its wall. */
const EYE_OUT_M = 0.3;
const HALF_SUN = 0.5;
const RADIANS = Math.PI / 180;
/** A thing before a wall that stands higher than this over the floor shuts it. */
const SHUTS_FROM_M = 0.6;

export function wiringGroundOf({ input, samples }: OfferWork): WiringGround {
  const { document, blockers, stepOf } = input;
  const scene = roofSceneOf(document, input.facts, input.worked);
  const surfaces = cableSurfacesOf(document, scene);
  const known = new Map<string, WallSun>();
  const looked = (wall: CableWall, alongM: number, floorM: number): WallSun => {
    const { by, liftM } = stepOf(wall.roof);
    const foot = plus(plus(wall.from, times(wall.along, alongM)), by);
    // Only the half of the sky before the wall lights it.
    const lit = samples.filter(
      ({ azimuthDeg }) =>
        Math.sin(azimuthDeg * RADIANS) * wall.out.east +
          Math.cos(azimuthDeg * RADIANS) * wall.out.north >
        0,
    );
    if (blockers === null) return { hours: (lit.length * HOURS_A_SAMPLE) / DAYS, shut: false };
    const eye = { ...outBy(foot, wall.out, EYE_OUT_M), height: floorM + HANGS_M + liftM };
    const skyline = skylineAt(blockers, eye);
    const sun = lit.filter((s) => sunPassOf(skyline, s.elevationDeg, s.azimuthDeg) >= HALF_SUN);
    const before = outBy(foot, wall.out, FRONT_M);
    const layer = layerAt(blockers, before);
    // A place the map has no height for reads as free.
    const shut = layer !== null && heightAt(layer, before) > floorM + liftM + SHUTS_FROM_M;
    return { hours: (sun.length * HOURS_A_SAMPLE) / DAYS, shut };
  };
  return {
    surfaces,
    scene,
    sunOn: (wall, alongM, floorM) => {
      // The sun of a wall is read every metre.
      const at = Math.min(Math.round(alongM), wall.lengthM);
      const key = `${surfaces.walls.indexOf(wall)}|${at}|${floorM}`;
      const held = known.get(key) ?? looked(wall, at, floorM);
      known.set(key, held);
      return held;
    },
    openSun: (at, upM, roof) => {
      if (blockers === null) return (samples.length * HOURS_A_SAMPLE) / DAYS;
      const { by, liftM } = stepOf(roof ?? 0);
      const skyline = skylineAt(blockers, { ...plus(at, by), height: upM + liftM });
      const sun = samples.filter(
        (s) => sunPassOf(skyline, s.elevationDeg, s.azimuthDeg) >= HALF_SUN,
      );
      return (sun.length * HOURS_A_SAMPLE) / DAYS;
    },
    withRows: (rows, kinds) =>
      document.panels === undefined
        ? document
        : { ...document, panels: { ...document.panels, rows, kinds } },
  };
}

/** How high a thing on its own stand is looked at. */
const STAND_EYE_M = 1;

/** The hours of sun a thing gets a day where it stands; none in a room, and none under panels. */
export function sunHoursOf(
  { surfaces, sunOn, openSun }: WiringGround,
  document: StudioDocument,
  thing: PlacedThing,
): number {
  const { place } = thing;
  if (place.on === 'inside' || (place.on === 'ground' && place.room === true)) return 0;
  if (place.on === 'wall') {
    const hung = floorOfHung(surfaces, place);
    return hung === null ? 0 : sunOn(hung.wall, hung.alongM, hung.floorM).hours;
  }
  if (standsUnder(document, thing)) return 0;
  const floor = place.on === 'roof' ? surfaces.floors.find(({ id }) => id === place.roof) : null;
  return openSun(place.at, (floor?.upAt(place.at) ?? 0) + STAND_EYE_M, floor?.roof ?? null);
}
