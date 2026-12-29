import { type CableSurfaces, floorUnder, outBy, sidesOf, times } from './cable-surfaces';
import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { objectsOf } from './objects-edit';
import { meetsShape, NearIndex, type Quad, ringsMeet } from './panel-quads';
import { thingRing } from './panel-room-blocks';
import { between, pointInside } from './roof-shape';
import type { WirePlace } from './wiring';
import { lowPanels, type PanelsNear } from './wiring-box-place';
import { plus } from './wiring-places';
import type { StandSize } from './wiring-stand-size';
import { keptGround, onWalkway } from './wiring-things';
import { FRONT_M, FULL_TURN, LOOK_M, wallFaceDeg } from './wiring-wall-spots';

/** Where a box stands by itself, on its own stand: near the edge of a roof, or beside the building. */

/** What a place on a stand is looked for on. */
export interface StandsOn {
  readonly document: StudioDocument;
  readonly surfaces: CableSurfaces;
}

const ROOF_IN_M = 0.55;
const HALF_TURN = 180;

/** Something that stands already, and how wide it is. */
export interface Standing {
  readonly at: GroundPoint;
  readonly wideM: number;
}

/** Whether a box of one size has the free space it needs before and beside what stands. */
const clearOf = (at: GroundPoint, size: StandSize, before: readonly Standing[]): boolean =>
  before.every(
    (other) => between(at, other.at) > FRONT_M + Math.max(0, other.wideM - size.wideM) / 2,
  );

/** What a box on its own stand is placed by: what it is near, and what stands already. */
export interface OnStand {
  readonly near: GroundPoint;
  readonly before: readonly Standing[];
  /** No place farther than this from `near` is taken. */
  readonly withinM?: number;
}

/** The places along the sides of the roofs, `outM` out of each, the nearest first. */
function placesBeside(
  document: StudioDocument,
  { near, withinM = Number.POSITIVE_INFINITY }: OnStand,
  outM: number,
) {
  return document.roofs
    .flatMap((_, roof) => sidesOf(document, roof))
    .flatMap((wall) =>
      Array.from({ length: Math.max(0, Math.ceil(wall.lengthM / STEP_M) - 2) }, (_, i) => {
        const at = outBy(plus(wall.from, times(wall.along, (i + 1) * STEP_M)), wall.out, outM);
        return { wall, at, far: between(at, near) };
      }),
    )
    .filter(({ far }) => far <= withinM)
    .sort((a, b) => a.far - b.far);
}
const STEP_M = LOOK_M * 2;

/** The low panels of each roof that a box of one size may not stand before, looked up once. */
export function lowPanelsOf(document: StudioDocument, size: StandSize): PanelsNear {
  const panels = new Map<string, NearIndex<Quad>>();
  return (roof, kept) => {
    const held = panels.get(roof);
    if (held !== undefined) return held.near(kept);
    const index = new NearIndex<Quad>(FRONT_M * 2);
    for (const quad of lowPanels(document, roof, size)) index.add(quad, quad);
    panels.set(roof, index);
    return index.near(kept);
  };
}

/**
 * Finds a place for boxes of one size on their own stand, one after the other: near the edge of a roof, and
 * where panels fill the roof, on the ground beside the building.
 */
export function freeStands(
  ask: StandsOn,
  size: StandSize,
  panelsOf: PanelsNear = lowPanelsOf(ask.document, size),
): (stand: OnStand) => WirePlace | null {
  return (stand) => onRoof(ask, size, panelsOf, stand) ?? onGround(ask, size, stand);
}

/** On a roof, near the edge, with no low panel before it. */
function onRoof(
  { document, surfaces }: StandsOn,
  size: StandSize,
  panelsOf: PanelsNear,
  stand: OnStand,
): WirePlace | null {
  const floors = new Map(surfaces.floors.map((floor) => [floor.roof, floor]));
  for (const { wall, at } of placesBeside(document, stand, -ROOF_IN_M)) {
    const floor = floors.get(wall.roof);
    if (floor === undefined || floor.normalAt(wall.from).up < 1) continue;
    const faceDeg = (wallFaceDeg(wall) + HALF_TURN) % FULL_TURN;
    const kept = keptGround({ at, faceDeg }, size);
    const clear =
      pointInside(at, floor.corners) &&
      !floor.keeps.some((ring) => pointInside(at, ring)) &&
      floorUnder(surfaces, at)?.roof === floor.roof &&
      clearOf(at, size, stand.before) &&
      ![...panelsOf(floor.id, kept)].some((quad) => ringsMeet(kept, quad)) &&
      !onWalkway(document, { at, faceDeg }, size);
    if (clear) return { on: 'roof', roof: floor.id, at, faceDeg, setBy: 'system' };
  }
  return null;
}

/** On the ground beside the building. */
function onGround(
  { document, surfaces }: StandsOn,
  size: StandSize,
  stand: OnStand,
): WirePlace | null {
  const things = objectsOf(document).filter(({ on }) => on === undefined);
  for (const { wall, at } of placesBeside(document, stand, GROUND_OUT_M + size.deepM / 2)) {
    const faceDeg = wallFaceDeg(wall);
    const kept = keptGround({ at, faceDeg }, size);
    const clear =
      floorUnder(surfaces, at) === null &&
      clearOf(at, size, stand.before) &&
      !surfaces.floors.some(({ corners }) => meetsShape(kept, corners)) &&
      !things.some((thing) => meetsShape(kept, thing.outline ?? thingRing(thing, 0)));
    if (clear) return { on: 'ground', at, faceDeg, setBy: 'system' };
  }
  return null;
}
/** A box on the ground stands this far from the wall behind it. */
const GROUND_OUT_M = 0.3;
