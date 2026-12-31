import { type CableFloor, type CableSurfaces, outBy, times } from './cable-surfaces';
import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { objectsOf } from './objects';
import { farFromRing, liesIn, meetsShape, type Quad, ringsMeet } from './panel-quads';
import { thingRing } from './panel-room-blocks';
import { cellsWalked } from './panel-way-floor';
import { roofKindOf } from './roof-kind';
import type { Touched } from './roof-scene';
import { between, nearestOnSegment } from './roof-shape';
import { objectKindOf } from './site-objects';
import type { WirePlace } from './wiring';
import type { NoPlace, PlaceRead, PlaceTip, PlaceWarn } from './wiring-place-read';
import { plus } from './wiring-places';
import type { CableWall } from './wiring-shapes';
import type { PlacedThing, StandSize } from './wiring-stand-size';
import { BOX_FRONT_M, freeOver, groundBeforeWall, groundOfBox, keptGround } from './wiring-things';
import {
  FULL_TURN,
  floorOfHung,
  HANGS_LEAST_M,
  HANGS_MOST_M,
  wallFaceDeg,
  wallOfPlace,
} from './wiring-wall-spots';

/**
 * A place a person drags an inverter, a board or the meter to: where it comes to stand
 * under the finger, and whether it can be there. The studio says no only where a thing cannot stand by
 * what it knows; every other thing about a place is a warning.
 */

const HALF_TURN = 180;
/** On a roof it stands this far in from the edge: the low wall round it hides nothing of it. */
const IN_M = 0.55;
/** An edge farther than this has no say in which way a thing on a roof looks. */
const EDGE_NEAR_M = 3;
/** A box ends this far from a corner of its wall. */
const CORNER_M = 0.05;
/** The steepest top a stand may stand on, by the up part of the way it looks. */
const STEEP_UP = Math.cos((10 * Math.PI) / HALF_TURN);
/** Free round the stair room, for people who come out in a fire. */
const WAY_OUT_M = 1;

const clamped = (value: number, least: number, most: number): number =>
  most < least ? (least + most) / 2 : Math.min(most, Math.max(least, value));

/** The nearest wall of some to a place, and how far it is. */
function nearestWall(walls: readonly CableWall[], at: GroundPoint) {
  let best: { readonly wall: CableWall; readonly at: GroundPoint; readonly far: number } | null =
    null;
  for (const wall of walls) {
    const on = nearestOnSegment(at, wall.from, wall.to);
    const far = between(on, at);
    if (best === null || far < best.far) best = { wall, at: on, far };
  }
  return best;
}

/** Where a thing of a size comes to stand under a finger; `was` is where it stood before. */
export function placeUnder(
  surfaces: CableSurfaces,
  { roof, wall: onWall, at, upM }: Touched,
  size: StandSize,
  was: WirePlace,
): WirePlace {
  const mine = surfaces.walls.filter((each) => each.roof === roof);
  const near = nearestWall(roof === null ? surfaces.walls : mine, at);
  if (onWall && near !== null) {
    const { wall } = near;
    const half = size.wideM / 2 + CORNER_M;
    const alongM = clamped(between(wall.from, near.at), half, wall.lengthM - half);
    const spot = plus(wall.from, times(wall.along, alongM));
    const place = { roof: wall.id, at: spot, faceDeg: wallFaceDeg(wall), upM: HANGS_LEAST_M };
    const hung = floorOfHung(surfaces, { on: 'wall', ...place, setBy: 'person' });
    if (size.onFloor === true) {
      return { on: 'wall', ...place, upM: size.highM / 2, setBy: 'person' };
    }
    const up = clamped(upM - (hung?.floorM ?? 0), HANGS_LEAST_M, HANGS_MOST_M);
    return { on: 'wall', ...place, upM: up, setBy: 'person' };
  }
  const floor = surfaces.floors.find((each) => each.roof === roof);
  if (floor === undefined) {
    const faceDeg = near === null ? was.faceDeg : wallFaceDeg(near.wall);
    return { on: 'ground', at, faceDeg, setBy: 'person' };
  }
  if (near === null || near.far > EDGE_NEAR_M) {
    return { on: 'roof', roof: floor.id, at, faceDeg: was.faceDeg, setBy: 'person' };
  }
  const inM = IN_M + size.deepM / 2;
  const spot = near.far < inM ? outBy(near.at, near.wall.out, -inM) : at;
  const faceDeg = (wallFaceDeg(near.wall) + HALF_TURN) % FULL_TURN;
  return { on: 'roof', roof: floor.id, at: spot, faceDeg, setBy: 'person' };
}

/** A thing that a person said stands in a room is moved along with its room, till they say *Outside*. */
export function stillInside(place: WirePlace, was: WirePlace): WirePlace {
  if (place.on === 'wall' && was.on === 'inside') {
    const { insideM } = was;
    return { ...place, on: 'inside', ...(insideM === undefined ? {} : { insideM }) };
  }
  return place.on === 'ground' && was.on === 'ground' && was.room === true
    ? { ...place, room: true }
    : place;
}

/** Something that stands already, and the ground it takes. */
interface Standing {
  readonly why: NoPlace;
  readonly ring: Quad;
}

/** The things, and the other cases of the wiring, on one roof or on the ground. */
function standingOn(
  document: StudioDocument,
  roof: string | null,
  others: readonly PlacedThing[],
): readonly Standing[] {
  const things = objectsOf(document)
    .filter(({ on }) => (on ?? null) === roof)
    .map((thing): Standing => {
      const near = objectKindOf(thing.kind) === 'neighbour';
      return { why: near ? 'neighbour' : 'thing', ring: thing.outline ?? thingRing(thing, 0) };
    });
  const boxes = others
    .filter(({ place }) => (place.on === 'roof' ? place.roof : null) === roof)
    .filter(({ place }) => place.on === 'roof' || place.on === 'ground')
    .map(({ place, size }): Standing => ({ why: 'thing', ring: groundOfBox(place, size) }));
  return [...things, ...boxes];
}

/** The low panels of a roof that may meet the ground a thing keeps, of those of `lowPanels`. */
export type PanelsNear = (roof: string, kept: Quad) => Iterable<Quad>;

/** The panels of a roof that are too low for a thing to stand under them, or for a person to work before it. */
export function lowPanels(
  { panels }: StudioDocument,
  roof: string,
  size: StandSize,
): readonly Quad[] {
  const overM = freeOver(size);
  const rows = (panels?.rows ?? []).filter(({ on, low }) => on === roof && low.metres < overM);
  return cellsWalked(rows, panels?.kinds ?? []).map(({ quad }) => quad);
}

/** Whether panels stand over a thing on a roof, high enough for it. */
function underPanels(
  { panels }: StudioDocument,
  place: Extract<WirePlace, { readonly on: 'roof' }>,
  size: StandSize,
): boolean {
  const body = groundOfBox(place, size);
  const rows = (panels?.rows ?? []).filter(({ on }) => on === place.roof);
  return cellsWalked(rows, panels?.kinds ?? []).some(({ quad }) => ringsMeet(body, quad));
}

/** A thing on the wall of a roof: whether it fits there, and nothing is before it. */
function onWallRead(
  document: StudioDocument,
  surfaces: CableSurfaces,
  place: Extract<WirePlace, { readonly on: 'wall' | 'inside' }>,
  size: StandSize,
  others: readonly PlacedThing[],
): PlaceRead {
  const hung = floorOfHung(surfaces, place);
  // A wall that is gone is told apart (`placeGone`).
  if (hung === null) return { refused: 'narrow', warns: [] };
  const { wall, alongM, floorM, floor } = hung;
  if (place.on === 'inside') return { refused: null, warns: [] };
  const half = size.wideM / 2;
  const topM = surfaces.floors.find(({ roof }) => roof === wall.roof)?.topM ?? 0;
  const short = topM - floorM < place.upM + size.highM / 2;
  if (short || alongM < half || alongM > wall.lengthM - half)
    return { refused: 'narrow', warns: [] };
  const before = groundBeforeWall(place, size);
  const things = standingOn(document, floor?.id ?? null, []);
  const met = things.find(({ ring }) => meetsShape(before, ring));
  const beside = others.some(({ place: other, size: { wideM, highM } }) => {
    if (other.on !== 'wall') return false;
    const at = wallOfPlace(surfaces, other);
    if (at === null || at.wall !== wall) return false;
    return (
      Math.abs(at.alongM - alongM) < (wideM + size.wideM) / 2 &&
      Math.abs(other.upM - place.upM) < (highM + size.highM) / 2
    );
  });
  const refused = met?.why ?? (beside ? 'thing' : null);
  const walk = things.some(({ ring }) => meetsShape(groundOfBox(place, size, BOX_FRONT_M), ring));
  return { refused, warns: walk ? ['walk'] : [] };
}

/** A thing on its stand on a roof. */
function onRoofRead(
  document: StudioDocument,
  floor: CableFloor,
  place: Extract<WirePlace, { readonly on: 'roof' }>,
  size: StandSize,
  others: readonly PlacedThing[],
  panelsOf: PanelsNear,
): PlaceRead {
  const body = groundOfBox(place, size);
  if (floor.normalAt(place.at).up < STEEP_UP) return { refused: 'steep', warns: [] };
  const kept = keptGround(place, size);
  const standing = standingOn(document, floor.id, others);
  const met = standing.find(({ ring }) => meetsShape(body, ring));
  const under = [...panelsOf(floor.id, kept)].some((quad) => ringsMeet(kept, quad));
  const rooms = document.roofs.filter(
    ({ id, corners }) => id !== floor.id && floor.keeps.includes(corners),
  );
  const off =
    !liesIn(body, [floor.corners]) || rooms.some(({ corners }) => meetsShape(body, corners));
  const refused = met?.why ?? (under ? 'panel' : off ? 'narrow' : null);
  if (refused !== null) return { refused, warns: [] };
  const stairs = rooms.filter((room) => roofKindOf(room) === 'stair_room');
  const wayOut = stairs.some(
    ({ corners }) =>
      body.some((at) => farFromRing(at, corners) < WAY_OUT_M) ||
      corners.some((at) => farFromRing(at, body) < WAY_OUT_M),
  );
  const front = groundOfBox(place, size, BOX_FRONT_M);
  const walk =
    !liesIn(front, [floor.corners]) ||
    rooms.some(({ corners }) => meetsShape(front, corners)) ||
    standing.some(({ ring }) => meetsShape(front, ring));
  const warns: PlaceWarn[] = [];
  if (wayOut) warns.push('way_out');
  if (walk) warns.push('walk');
  return { refused: null, warns };
}

/** Whether what a place names is still there: its wall, or its roof. */
export function placeGone(surfaces: CableSurfaces, place: WirePlace): boolean {
  if (place.on === 'ground') return false;
  if (place.on === 'roof') return !surfaces.floors.some(({ id }) => id === place.roof);
  return wallOfPlace(surfaces, place) === null;
}

/** Whether a thing stands on a roof under panels: no sun comes there. */
export const standsUnder = (document: StudioDocument, { place, size }: PlacedThing): boolean =>
  place.on === 'roof' && underPanels(document, place, size);

/** What a person should know of a good place; `null` with nothing to say. */
function tipOf(document: StudioDocument, thing: PlacedThing): PlaceTip | null {
  const { place } = thing;
  if (place.on === 'roof') return standsUnder(document, thing) ? 'under_panels' : null;
  if (place.on === 'ground') return place.room === true ? null : 'water';
  if (place.on === 'inside') return null;
  const roof = document.roofs.find(({ id }) => id === place.roof);
  return roof !== undefined && roofKindOf(roof) === 'stair_room' ? 'door_side' : null;
}

/** Whether a thing may stand at a place, and what a person should know of it there. */
export function placeReadOf(
  document: StudioDocument,
  surfaces: CableSurfaces,
  thing: PlacedThing,
  others: readonly PlacedThing[],
  /** Of who reads many places: the panels looked up once. */
  panelsOf: PanelsNear = (roof) => lowPanels(document, roof, thing.size),
): PlaceRead {
  const read = placeStands(document, surfaces, thing, others, panelsOf);
  const tip = read.refused === null && read.warns.length === 0 ? tipOf(document, thing) : null;
  return tip === null ? read : { ...read, tip };
}

/** Whether it may stand there, and what is in its way. */
function placeStands(
  document: StudioDocument,
  surfaces: CableSurfaces,
  { place, size }: PlacedThing,
  others: readonly PlacedThing[],
  panelsOf: PanelsNear,
): PlaceRead {
  if (place.on === 'wall' || place.on === 'inside') {
    return onWallRead(document, surfaces, place, size, others);
  }
  if (place.on === 'roof') {
    const floor = surfaces.floors.find(({ id }) => id === place.roof);
    if (floor === undefined) return { refused: 'narrow', warns: [] };
    return onRoofRead(document, floor, place, size, others, panelsOf);
  }
  const body = groundOfBox(place, size);
  const standing = standingOn(document, null, others);
  const met = standing.find(({ ring }) => meetsShape(body, ring));
  const house = document.roofs.some(({ corners }) => meetsShape(body, corners));
  const walk = document.roofs.some(({ corners }) =>
    meetsShape(groundOfBox(place, size, BOX_FRONT_M), corners),
  );
  return { refused: met?.why ?? (house ? 'narrow' : null), warns: walk ? ['walk'] : [] };
}
