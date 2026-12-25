import type { Roof, StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { groundRoofHeightM } from './roof-height';
import {
  LEVEL_M,
  type RoofFacts,
  roofFloorM,
  roofHasWalls,
  roofMaterialNow,
  roofSloped,
} from './roof-levels';
import type { MeetChoice, RoofMeeting } from './roof-meeting';
import type { RoofKind } from './roof-parts';
import {
  type FlatShape,
  farApart,
  joined,
  metWith,
  ringAreaM2,
  shapeOf,
  shapesArea,
  shared,
  stretchesTaken,
  without,
} from './roof-polygons';

/**
 * How a new roof meets the roofs already standing: inside one, beside one,
 * partly over one, or over a whole one. From that the studio guesses what the new roof is, which
 * roof it stands on and belongs to, and its first height — and offers the other likely kinds as
 * chips, so a wrong guess is one tap. Only the new roof is placed this way: a roof already standing
 * never changes what it is. No roof is refused for lying over another.
 */

/** A stair room is smaller than this; a bigger roof on a roof is an upper floor. */
export const STAIR_ROOM_MAX_M2 = 20;
/** Before heights are read, a roof inside another this small, or this narrow, is first a hole. */
export const HOLE_MAX_M2 = 4;
export const HOLE_SIDE_MAX_M = 1.5;
/** A share of a roof this near the whole is the whole. */
const WHOLE = 0.999;
/** Ground smaller than this is no ground, in square metres. */
const NO_GROUND_M2 = 1e-3;

interface Over {
  readonly index: number;
  readonly areaM2: number;
  /** The share of the new roof this roof is under, and the share of this roof the new one covers. */
  readonly ofNew: number;
  readonly ofOther: number;
  /** The pieces of ground the two share: two where the new roof bridges a gap in this one. */
  readonly pieces: number;
}

function shortestSide(corners: readonly GroundPoint[]): number {
  return Math.min(
    ...corners.map((corner, i) => {
      const next = corners[(i + 1) % corners.length] as GroundPoint;
      return Math.hypot(next.east - corner.east, next.north - corner.north);
    }),
  );
}

/** Shapes that are one outline with no hole in it: that outline, else `null`. */
function oneOutline(shapes: readonly FlatShape[] | null): readonly GroundPoint[] | null {
  const [only, ...more] = shapes ?? [];
  return only === undefined || more.length > 0 || only.holes.length > 0 ? null : only.outer;
}

/** The roofs a new outline lies over, and how much of each. */
function oversOf(document: StudioDocument, corners: readonly GroundPoint[]): Over[] {
  const area = ringAreaM2(corners);
  return document.roofs.flatMap((roof, index) => {
    if (farApart(corners, roof.corners)) return [];
    const ground = shared([shapeOf(corners)], [shapeOf(roof.corners)]) ?? [];
    const both = shapesArea(ground);
    if (both < NO_GROUND_M2) return [];
    const ofOther = both / ringAreaM2(roof.corners);
    return [{ index, areaM2: both, ofNew: both / area, ofOther, pieces: ground.length }];
  });
}

/** A roof that stands on no other and is part of none. */
const byItself = (roof: Roof) => roof.on === undefined && roof.partOf === undefined;

/** The roofs a new outline meets along an edge, with none of its ground over them. */
function besideOf(document: StudioDocument, corners: readonly GroundPoint[]): number[] {
  return document.roofs.flatMap((roof, index) => {
    const meets = corners.some(
      (corner, i) =>
        stretchesTaken(corner, corners[(i + 1) % corners.length] as GroundPoint, roof.corners)
          .length > 0,
    );
    return meets ? [index] : [];
  });
}

/** A roof inside another: a dormer on a sloped one; else small is a hole, mid a stair room. */
function insideKind(corners: readonly GroundPoint[], under: Roof, facts: RoofFacts): RoofKind {
  if (roofSloped(under, facts)) return 'dormer';
  const area = ringAreaM2(corners);
  if (area < HOLE_MAX_M2 || shortestSide(corners) < HOLE_SIDE_MAX_M) return 'hole';
  return area < STAIR_ROOM_MAX_M2 ? 'stair_room' : 'upper_floor';
}

const apart = (corners: readonly GroundPoint[]): RoofMeeting => ({
  place: 'apart',
  corners,
  kind: 'building',
  choices: ['building', 'open_shed'],
  on: null,
  partOf: null,
  joinWith: null,
  joined: null,
  across: false,
  startsLike: null,
  joinFirst: false,
  toCheck: false,
});

/** The one outline a roof on `corners` makes with the roof at `index`; `null` where they make none. */
export function outlineJoined(
  document: StudioDocument,
  corners: readonly GroundPoint[],
  index: number,
): readonly GroundPoint[] | null {
  const other = document.roofs[index];
  return other === undefined
    ? null
    : oneOutline(joined([shapeOf(corners)], [shapeOf(other.corners)]));
}

/**
 * A new roof beside others: its own building, and Join where it makes one outline with one. The one at
 * the height a new roof starts at comes first; else one that stands by itself, at any height: the new
 * roof's own is not read yet, so only the person knows whether the two are one.
 */
function besideMeeting(
  document: StudioDocument,
  corners: readonly GroundPoint[],
  beside: readonly number[],
  facts: RoofFacts,
  as: Roof | undefined,
): RoofMeeting {
  // A new roof on the ground stands a plinth and a storey up until its height is read.
  const own = groundRoofHeightM({ storeyHeightM: facts.storeyHeightM, roof: facts });
  const joins = beside.filter((index) => outlineJoined(document, corners, index) !== null);
  const level = joins.find((index) => Math.abs(roofFloorM(document, index, facts) - own) < LEVEL_M);
  const met = level ?? joins.find((index) => byItself(document.roofs[index] as Roof));
  const neighbour = level === undefined ? undefined : document.roofs[level];
  // Two sloped roofs of one material side by side at one height would cut through each other: joined is
  // the likely truth. A roof just drawn starts like this neighbour, so it is what the neighbour is; a
  // roof that already says what it is made of and how it is shaped is taken at its word.
  const alike =
    neighbour !== undefined &&
    (as === undefined ||
      (roofSloped(as, facts) && roofMaterialNow(as) === roofMaterialNow(neighbour)));
  const joinFirst = neighbour !== undefined && alike && roofSloped(neighbour, facts);
  const choices: MeetChoice[] = ['building', 'open_shed'];
  if (met !== undefined) choices.splice(joinFirst ? 0 : 1, 0, 'join');
  const startsLike = met ?? beside[0] ?? null;
  return {
    ...apart(corners),
    place: 'beside',
    choices,
    joinWith: met ?? null,
    joined: met === undefined ? null : outlineJoined(document, corners, met),
    startsLike,
    joinFirst,
  };
}

/** A new roof inside one other: its kind by its size and what it lies in, and the chips for the rest. */
function insideMeeting(base: RoofMeeting, under: Roof, facts: RoofFacts): RoofMeeting {
  const kind = insideKind(base.corners, under, facts);
  const standing: RoofKind = kind === 'upper_floor' ? 'upper_floor' : 'stair_room';
  const offered: MeetChoice[] = [standing, 'hole', 'open_shed', 'separate_part'];
  const choices = [kind, ...offered.filter((choice) => choice !== kind)];
  return { ...base, place: 'inside', kind, choices };
}

/** Cut to edge, after the other chips, only when it leaves the new roof in one piece (E020). */
function withCut(
  document: StudioDocument,
  base: RoofMeeting,
  overs: readonly Over[],
  choices: readonly MeetChoice[],
): MeetChoice[] {
  const cut = cutToEdge(
    document,
    base.corners,
    overs.map((over) => over.index),
  );
  return cut === null ? [...choices] : [...choices, 'cut_to_edge'];
}

/** A new roof partly over others: an upper floor that sticks out, or cut back to their edge. */
function partlyOver(
  document: StudioDocument,
  base: RoofMeeting,
  overs: readonly Over[],
): RoofMeeting {
  const choices = withCut(document, base, overs, ['upper_floor', 'open_shed']);
  const across = overs.some((over) => over.index === base.startsLike && over.pieces > 1);
  return { ...base, place: 'partly_over', kind: 'upper_floor', choices, across };
}

/**
 * The roof a new outline lies inside, of the roofs under it: the highest one that covers it whole
 * and is bigger than it. An open shed is a cover, not a floor: a roof drawn under one lies in the
 * walled roof beneath, where there is one. `null` when a higher roof takes only part of it.
 */
function holderOf(document: StudioDocument, overs: readonly Over[], facts: RoofFacts): Over | null {
  const floor = (over: Over) => roofFloorM(document, over.index, facts);
  const walled = (over: Over) => roofHasWalls(document.roofs[over.index] as Roof);
  const covering = overs.filter((over) => over.ofNew >= WHOLE && over.ofOther < WHOLE);
  const floors = covering.filter(walled);
  const pool = floors.length > 0 ? floors : covering;
  if (pool.length === 0) return null;
  const holder = pool.reduce((a, b) => (floor(b) > floor(a) ? b : a));
  // A walled roof higher than the holder that takes only part of the outline: it is partly over that one.
  const above = overs.some((over) => walled(over) && floor(over) > floor(holder) + LEVEL_M);
  return above ? null : holder;
}

/** A new roof with ground over other roofs: inside one, over a whole one, or partly over. */
function overMeeting(
  document: StudioDocument,
  corners: readonly GroundPoint[],
  overs: readonly Over[],
  facts: RoofFacts,
): RoofMeeting {
  const holder = holderOf(document, overs, facts);
  if (holder !== null) {
    // It stands on the roof it lies in, whatever lies under that one.
    const base = { ...apart(corners), on: holder.index, toCheck: true, startsLike: holder.index };
    return insideMeeting(base, document.roofs[holder.index] as Roof, facts);
  }
  // It is counted from the highest roof under it, and belongs to the roof it covers most.
  const highest = overs.reduce((a, b) =>
    roofFloorM(document, b.index, facts) > roofFloorM(document, a.index, facts) ? b : a,
  );
  const most = overs.reduce((a, b) => (b.areaM2 > a.areaM2 ? b : a));
  const partOf = most.index === highest.index ? null : most.index;
  // Until heights are read the new roof is taken as the higher one: marked to check.
  const base = {
    ...apart(corners),
    on: highest.index,
    partOf,
    toCheck: true,
    startsLike: most.index,
  };
  if (most.ofOther < WHOLE) return partlyOver(document, base, overs);
  const choices = withCut(document, base, overs, ['open_shed', 'upper_floor']);
  return { ...base, place: 'over_whole', kind: 'open_shed', choices };
}

/**
 * How a new roof on these corners meets the design's roofs. The corners are first moved onto any
 * roof they lie within 0.3 m of, so a stair room drawn on the outer wall is inside its roof.
 */
export function meetingOf(
  document: StudioDocument,
  drawn: readonly GroundPoint[],
  facts: RoofFacts,
  /** The roof as it is, where it already says what it is made of: a copy, or a roof moved here. */
  as?: Roof,
): RoofMeeting {
  let corners = [...drawn];
  for (const roof of document.roofs) corners = metWith(corners, roof.corners);
  const overs = oversOf(document, corners);
  if (overs.length > 0) return overMeeting(document, corners, overs, facts);
  const beside = besideOf(document, corners);
  if (beside.length === 0) return apart(corners);
  return besideMeeting(document, corners, beside, facts, as);
}

/**
 * A new roof cut back to the edge of the roofs it lies over — all of the design's, or the ones
 * named: what is left of it, when that is one piece with no hole in it.
 */
export function cutToEdge(
  document: StudioDocument,
  corners: readonly GroundPoint[],
  over?: readonly number[],
): readonly GroundPoint[] | null {
  const roofs = document.roofs.filter((_, index) => over === undefined || over.includes(index));
  const left =
    without(
      [shapeOf(corners)],
      roofs.map((roof) => shapeOf(roof.corners)),
    ) ?? [];
  const piece = left[0];
  return left.length === 1 && piece !== undefined && piece.holes.length === 0 ? piece.outer : null;
}
