import type { Roof } from './document';
import type { GroundPoint } from './ground';
import { objectsOf } from './objects-edit';
import { farFromLine, type Quad, quadMiddle } from './panel-quads';
import { type RoomInput, thingRing, wayUpGround } from './panel-room-blocks';

import { roofSidesOf, standsOn } from './roof-kind';
import type { RoofFacts } from './roof-levels';
import { besideSides, type EdgeStretch, parapetInM, parapetNow } from './roof-open-edges';
import { stairsOf } from './roof-stairs';
import { objectKindOf } from './site-objects';

/**
 * The edge of a roof as a person on it meets it: where nothing stops a fall, and where
 * people come up. An edge is safe along another roof's wall, along a wall high enough to stop a fall,
 * and along a rail a person drew.
 */

/** A stretch of the roof's edge no one may walk along, and how near its line. */
interface EdgeLine {
  readonly from: GroundPoint;
  readonly to: GroundPoint;
  readonly keepM: number;
}

const between = (a: GroundPoint, b: GroundPoint, share: number): GroundPoint => ({
  east: a.east + (b.east - a.east) * share,
  north: a.north + (b.north - a.north) * share,
});

/** Whether a drawn rail, high enough to stop a fall, runs along a stretch of edge. */
function railAlong(
  { document, panel }: Pick<RoomInput, 'document' | 'panel'>,
  roof: Roof,
  from: GroundPoint,
  to: GroundPoint,
) {
  const middle = between(from, to, 0.5);
  return (document.panels?.safety.lines ?? []).some(
    (line) =>
      line.on === roof.id &&
      line.kind === 'rail' &&
      (line.height?.metres ?? panel.fallWallM) >= panel.fallWallM &&
      farFromLine(middle, line.from, line.to) < RAIL_NEAR_M,
  );
}
/** A rail guards the edge it stands this near to. */
const RAIL_NEAR_M = 0.6;

/**
 * The stretches of each side as a person meets them. A wall a person set says nothing of the roof beside
 * it, so that side is read against its neighbours too: a higher roof's wall still stops a fall.
 */
function sidesMet(
  { document, facts, worked }: Pick<RoomInput, 'document' | 'facts' | 'worked'>,
  index: number,
): readonly (readonly EdgeStretch[])[] {
  const edges = worked.edges[index] ?? [];
  if (!edges.some((side) => side.some(({ state }) => state === 'person'))) return edges;
  const beside = besideSides(document, index, facts);
  return edges.map((side, at) =>
    side.flatMap((edge) =>
      edge.state === 'person' ? (beside[at] ?? []).map((part) => ({ ...edge, ...part })) : [edge],
    ),
  );
}

/** The edge gap of one side of a flat roof. */
const gapAt = (roof: Roof, side: number, facts: RoofFacts): number =>
  roofSidesOf(roof)[side]?.setbackM ?? roof.setback?.metres ?? facts.setbackM;

/** A wall of its own along an edge, high enough to stop a fall. */
const wallStops = ({ panel }: Pick<RoomInput, 'panel'>, edge: EdgeStretch): boolean =>
  edge.wall && edge.metres >= panel.fallWallM;

/** Each stretch of the roof's edge: shut up to its edge gap where nothing stops a fall. */
export function edgeLinesOf(input: RoomInput, index: number): readonly EdgeLine[] {
  const { document, facts } = input;
  const met = sidesMet(input, index);
  const roof = document.roofs[index] as Roof;
  const wallIn = parapetInM(parapetNow(document, roof, facts));
  return roof.corners.flatMap((from, side) => {
    const to = roof.corners[(side + 1) % roof.corners.length] as GroundPoint;
    return (met[side] ?? []).map((edge): EdgeLine => {
      const [a, b] = [between(from, to, edge.from), between(from, to, edge.to)];
      // Another roof's wall, or a floor of the same height, is no edge to fall from.
      const guarded = edge.other !== null || wallStops(input, edge) || railAlong(input, roof, a, b);
      const keepM = guarded ? (edge.wall ? wallIn : 0) : gapAt(roof, side, facts);
      return { from: a, to: b, keepM: edge.state === 'shared' ? 0 : keepM };
    });
  });
}

/** A stretch of a roof's edge. */
export interface RoofStretch {
  /** The roof, by id. */
  readonly on: string;
  readonly from: GroundPoint;
  readonly to: GroundPoint;
}

type EdgesInput = Pick<RoomInput, 'document' | 'facts' | 'panel' | 'worked'>;

/** The stretches of a roof's edge that are asked for. */
function stretchesOn(
  input: EdgesInput,
  index: number,
  wanted: (edge: EdgeStretch) => boolean,
): readonly RoofStretch[] {
  const met = sidesMet(input, index);
  const roof = input.document.roofs[index] as Roof;
  return roof.corners.flatMap((corner, side) => {
    const next = roof.corners[(side + 1) % roof.corners.length] as GroundPoint;
    return (met[side] ?? []).filter(wanted).map((edge): RoofStretch => {
      const [from, to] = [between(corner, next, edge.from), between(corner, next, edge.to)];
      return { on: roof.id, from, to };
    });
  });
}

/** The stretches of a roof's edge open to a fall: no higher roof's wall, no wall high enough, no rail. */
export function openStretchesOn(input: EdgesInput, index: number): readonly RoofStretch[] {
  const roof = input.document.roofs[index] as Roof;
  const open = stretchesOn(input, index, (edge) => edge.other === null && !wallStops(input, edge));
  return open.filter(({ from, to }) => !railAlong(input, roof, from, to));
}

/** The stretches of a roof's edge with a wall that stops a fall: its own, or a higher roof's. */
export const walledStretchesOn = (input: EdgesInput, index: number): readonly RoofStretch[] =>
  stretchesOn(
    input,
    index,
    (edge) => edge.state === 'under' || (edge.state !== 'shared' && wallStops(input, edge)),
  );

/**
 * The stretches of a roof's edge open to the sky, each with the height of the roof's own wall there over
 * its floor, 0 with none: where a roof as high or higher stands there is no edge to fall from.
 */
export function skyEdgesOn(
  input: Pick<RoomInput, 'document' | 'facts' | 'worked'>,
  index: number,
): readonly (Pick<RoofStretch, 'from' | 'to'> & { readonly wallM: number })[] {
  const { corners } = input.document.roofs[index] as Roof;
  return sidesMet(input, index).flatMap((side, at) => {
    const from = corners[at] as GroundPoint;
    const to = corners[(at + 1) % corners.length] as GroundPoint;
    return side
      .filter((edge) => edge.other === null)
      .map((edge) => ({
        from: between(from, to, edge.from),
        to: between(from, to, edge.to),
        wallM: edge.wall ? edge.metres : 0,
      }));
  });
}

/** Whether an edge of the roof is open to a fall somewhere. */
export const openEdgeOn = (input: RoomInput, index: number): boolean =>
  openStretchesOn(input, index).length > 0;

/** Whether nobody walks round the panels along the edge: it is open to a fall, or its gap is too narrow. */
export function edgeShutOn(input: RoomInput, index: number): boolean {
  const { document, facts, panel } = input;
  const roof = document.roofs[index] as Roof;
  const narrow = roof.corners.some((_, side) => gapAt(roof, side, facts) < panel.personM);
  return narrow || openEdgeOn(input, index);
}

/** One place where people come onto a roof, and the ground they step out of there: a person leaves it on any side. */
export interface WayUp {
  readonly at: GroundPoint;
  readonly from: Quad;
  /**
   * How they come: out of a door (a hatch, a stair room's door), up at an edge (a way up a person
   * marked, outside stairs), or across from a floor of the same height beside it.
   */
  readonly by: 'door' | 'edge' | 'floor';
}

/** Where people come onto the roof. */
export function waysOnto(
  input: Pick<RoomInput, 'document' | 'facts' | 'worked'>,
  index: number,
): readonly WayUp[] {
  const { document, facts, worked } = input;
  const roof = document.roofs[index] as Roof;
  const set = (document.panels?.safety.waysUp ?? [])
    .filter((way) => way.on === roof.id)
    .map(({ at }): WayUp => ({ at, from: wayUpGround(at), by: 'edge' }));
  const hatches = objectsOf(document)
    .filter((object) => object.on === roof.id && objectKindOf(object.kind) === 'roof_hatch')
    .map((object): WayUp => ({ at: object.at, from: thingRing(object, 0), by: 'door' }));
  const stairs = stairsOf(document, worked.edges, facts.clearPathM);
  const room = stairs === null ? undefined : document.roofs[stairs.roof];
  const onto =
    stairs === null || room === undefined
      ? null
      : stairs.outside
        ? stairs.roof
        : standsOn(document, room);
  // Out of the stairs a person steps through the door, at the strip's near side.
  const strip: WayUp[] =
    stairs !== null && onto === index
      ? [
          {
            at: quadMiddle(stairs.strip),
            from: stairs.strip.slice(0, 2),
            by: stairs.outside ? 'edge' : 'door',
          },
        ]
      : [];
  // A floor of the same height beside it is walked across.
  const seams = roof.corners.flatMap((from, side) => {
    const to = roof.corners[(side + 1) % roof.corners.length] as GroundPoint;
    return (worked.edges[index]?.[side] ?? [])
      .filter((edge) => edge.state === 'shared')
      .map((edge): WayUp => {
        const at = between(from, to, (edge.from + edge.to) / 2);
        return { at, from: [at], by: 'floor' };
      });
  });
  return [...set, ...hatches, ...strip, ...seams];
}
