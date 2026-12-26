import type { Roof, StudioDocument } from './document';
import type { GroundPoint } from './ground';
import type { RoomFor } from './objects-copies';
import { objectsOf } from './objects-edit';
import { liesIn, meetsShape, quadMiddle } from './panel-quads';
import { thingGround } from './panel-room-blocks';
import { belongsTo, roofKindOf, roofPlaceOf, standsOn } from './roof-kind';
import { roofHasWalls } from './roof-levels';
import { between, pointInside } from './roof-shape';
import { objectFactsOf, type SiteObject } from './site-objects';

/**
 * Whether a thing has room where it would stand: what Rows, Mirror, Copy and Best spot ask before they
 * offer a place. A person's own drag or tap is never asked: they have the last word.
 */

type Ring = readonly GroundPoint[];

/** A tree stands on its trunk: another crown, or a roof under its leaves, takes no room from it. */
const TRUNK_M = 0.4;

const hasCrown = (object: SiteObject) =>
  objectFactsOf(object).shade.some((box) => box.round === true);

/** The ground a thing itself needs, `gapM` wider on every side: its trunk, else its box or its round. */
function groundOf(object: SiteObject, gapM: number): Ring {
  if (!hasCrown(object)) return thingGround(object, gapM);
  const trunk = (metres: number) => ({ metres, setBy: 'system' as const });
  return thingGround({ ...object, width: trunk(TRUNK_M), depth: trunk(TRUNK_M) }, gapM);
}

/** A ring with the circle round it, so one far away is passed over at once. */
interface Kept {
  readonly ring: Ring;
  readonly middle: GroundPoint;
  readonly reachM: number;
}

function keptOf(ring: Ring): Kept {
  const middle = quadMiddle(ring);
  return { ring, middle, reachM: Math.max(0, ...ring.map((p) => between(p, middle))) };
}

const areMet = (ground: Kept, other: Kept) =>
  between(ground.middle, other.middle) <= ground.reachM + other.reachM &&
  meetsShape(ground.ring, other.ring);

/** What of the roofs is in a thing's way: on a roof or in a court, what stands there and every other hole; else every house. */
function roofsInWay(document: StudioDocument, on: number): readonly Kept[] {
  const under = new Set<number>();
  for (let at: number | null = on; at !== null && at >= 0 && !under.has(at); ) {
    under.add(at);
    const roof: Roof | undefined = document.roofs[at];
    at = roof === undefined ? null : (standsOn(document, roof) ?? belongsTo(document, roof));
  }
  return document.roofs.flatMap((roof, index) => {
    if (under.has(index)) return [];
    const inWay = roofHasWalls(roof) || (on >= 0 && roofKindOf(roof) === 'hole');
    return inWay ? [keptOf(roof.corners)] : [];
  });
}

/** What holds a place: the outline a thing there stays inside (`null` on open ground), and the roofs in its way. */
interface Standing {
  readonly edge: Ring | null;
  readonly roofs: readonly Kept[];
}

const standingOn = (document: StudioDocument, home: number): Standing => ({
  edge: document.roofs[home]?.corners ?? null,
  roofs: roofsInWay(document, home),
});

/**
 * What holds each place a copy of a thing may go. From a roof's top none goes down into its court, and
 * from a court none goes out of it. From the open ground, one may go into any open court.
 */
function standingsOf(document: StudioDocument, thing: SiteObject): (at: GroundPoint) => Standing {
  const index = roofPlaceOf(document, thing.on);
  const courts = document.roofs.flatMap((roof, place) => {
    const isOwn = index < 0 || roofPlaceOf(document, roof.partOf) === index;
    return roofKindOf(roof) === 'hole' && isOwn ? [{ place, corners: roof.corners }] : [];
  });
  const courtAt = (at: GroundPoint) => courts.find(({ corners }) => pointInside(at, corners));
  const court = courtAt(thing.at);
  if (index >= 0 || court !== undefined) {
    const own = standingOn(document, court?.place ?? index);
    return () => own;
  }
  const open = standingOn(document, index);
  const each = new Map(courts.map(({ place }) => [place, standingOn(document, place)]));
  return (at) => each.get(courtAt(at)?.place ?? index) ?? open;
}

/**
 * Asks about places for a thing or its copies, on its roof or on the ground. `walls`: the walls along
 * that roof's edges, as they lie in the design. `isMoved`: the thing itself goes there, so where it
 * stands now is in no way. `overEdge`: it may hang over the roof's edge, its middle on the roof.
 */
export function roomOn(
  document: StudioDocument,
  thing: SiteObject,
  walls: readonly Ring[],
  { isMoved = false, overEdge = false }: { isMoved?: boolean; overEdge?: boolean } = {},
): RoomFor {
  const index = roofPlaceOf(document, thing.on);
  const isOnGround = index < 0;
  const standingAt = standingsOf(document, thing);
  const parapets = walls.map(keptOf);
  const things = objectsOf(document)
    .filter((other) => !(isMoved && other.id === thing.id))
    .filter((other) => roofPlaceOf(document, other.on) === index)
    // A slope is ground: things stand on it.
    .filter((other) => other.kind !== 'terrain_slope')
    .map((other) => keptOf(other.outline ?? groundOf(other, 0)));
  return (object, gapM = 0) => {
    const ground = keptOf(groundOf(object, gapM));
    const isMet = (other: Kept) => areMet(ground, other);
    const { edge, roofs } = standingAt(object.at);
    const isPast = (ring: Ring) =>
      overEdge
        ? !pointInside(object.at, ring)
        : !liesIn(ground.ring, [ring]) || parapets.some(isMet);
    if (edge !== null && isPast(edge)) return isOnGround ? 'on_roof' : 'off_roof';
    if (roofs.some(isMet)) return isOnGround ? 'on_roof' : 'taken';
    return things.some(isMet) ? 'taken' : null;
  };
}

/**
 * What a thing's copies are asked. Where a person let the thing itself hang over its roof's edge, its
 * copies may hang there too.
 */
export function roomForCopies(
  document: StudioDocument,
  object: SiteObject,
  walls: readonly Ring[],
): RoomFor {
  const room = roomOn(document, object, walls);
  return room(object) === 'off_roof' ? roomOn(document, object, walls, { overEdge: true }) : room;
}
