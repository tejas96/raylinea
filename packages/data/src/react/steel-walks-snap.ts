import {
  type GroundPoint,
  type LaneRoom,
  pointInside,
  type RoofScene,
  type SteelMarketFacts,
  type SteelUse,
  type SteelWalk,
  type StudioDocument,
  type WalkDraft,
  type WalkLane,
  type WalkSite,
  type WalkWhere,
  walkDraftOf,
  walkKindFirst,
  walkKindsOf,
  walkLanesFor,
  walkNearestOn,
  walkPlacesOf,
  walkStartOf,
} from '@raylinea/domain';
import { walkUpFactsOf } from './steel-walks-changes';

/**
 * Where a tap of *Draw your own* lands: on the middle of a gap between rows
 * when it falls near one, on another walkway's line to join it at a T, and on a sloped roof along the way
 * its ribs run, down the slope, or the way its purlins run, across it.
 */

/** A tap this near a gap's middle or a walkway's line lands on it. */
const SNAP_M = 0.4;
/** A stretch this near the way the ribs or the purlins run is laid along it. */
const SNAP_DEG = 12;

/** The way a roof falls at a point, seen from above, of length 1; `null` on a flat roof. */
function downAt(scene: RoofScene, roof: number, at: GroundPoint): GroundPoint | null {
  const face = scene.faces.find((one) => one.roof === roof && pointInside(at, one.corners));
  const [a, b, c] = face?.corners ?? [];
  if (a === undefined || b === undefined || c === undefined) return null;
  const u = { e: b.east - a.east, n: b.north - a.north, z: b.up - a.up };
  const v = { e: c.east - a.east, n: c.north - a.north, z: c.up - a.up };
  const normal = { e: u.n * v.z - u.z * v.n, n: u.z * v.e - u.e * v.z, z: u.e * v.n - u.n * v.e };
  const flat = Math.hypot(normal.e, normal.n);
  if (flat < 1e-6 || Math.abs(normal.z) < 1e-9) return null;
  // Water runs the way the face's normal leans, seen from above.
  const sign = normal.z > 0 ? 1 : -1;
  return { east: (normal.e / flat) * sign, north: (normal.n / flat) * sign };
}

/** A stretch from `before` turned onto the way the ribs or the purlins run, where it is near one. */
function alongTheSheet(before: GroundPoint, at: GroundPoint, down: GroundPoint): GroundPoint {
  const way = { east: at.east - before.east, north: at.north - before.north };
  const long = Math.hypot(way.east, way.north);
  if (long < 1e-6) return at;
  for (const axis of [down, { east: down.north, north: -down.east }]) {
    const cos = (way.east * axis.east + way.north * axis.north) / long;
    if (Math.abs(cos) >= Math.cos((SNAP_DEG * Math.PI) / 180)) {
      const by = long * Math.sign(cos);
      return { east: before.east + axis.east * by, north: before.north + axis.north * by };
    }
  }
  return at;
}

/** The room the walkways of a design are offered with: the start width how often people come sets. */
export function walkRoomOf(facts: SteelMarketFacts, use: SteelUse | undefined): LaneRoom {
  const start = walkStartOf(use, facts.walkway);
  return { halfM: start.widthM / 2, clearM: facts.clearM.person, fragileM: 0 };
}

export function snapOf(
  site: WalkSite,
  scene: RoofScene,
  document: StudioDocument | null,
  facts: SteelMarketFacts,
  use: SteelUse | undefined,
): (on: string, at: GroundPoint, before: GroundPoint | null) => GroundPoint {
  const lanes = new Map<string, readonly WalkLane[]>();
  const room = walkRoomOf(facts, use);
  const lanesOn = (on: string) => {
    const known = lanes.get(on);
    if (known !== undefined) return known;
    const roof = site.roofs.find((one) => one.id === on);
    const made = roof === undefined ? [] : walkLanesFor(roof, site, room);
    lanes.set(on, made);
    return made;
  };
  return (on, at, before) => {
    const lines = [
      ...lanesOn(on).map((lane) => lane.line),
      ...(document?.steel?.walks ?? []).filter((walk) => walk.on === on).map((walk) => walk.line),
    ];
    const near = lines.map((line) => walkNearestOn(line, at)).sort((a, b) => a.off - b.off)[0];
    if (near !== undefined && near.off <= SNAP_M) return near.at;
    const roof = document?.roofs.findIndex((one) => one.id === on) ?? -1;
    const down = roof < 0 ? null : downAt(scene, roof, at);
    return before === null || down === null ? at : alongTheSheet(before, at, down);
  };
}

/** A row this near the points drawn is the one a drawn walkway serves. */
const NEAR_ROW_M = 5;

/**
 * A walkway drawn by hand, as its kind starts on its roof: raised in front of a tall row it runs beside,
 * else the roof's first kind; the width and the way up how often people come sets.
 */
export function drawnDraftOf(input: {
  readonly site: WalkSite;
  readonly on: string;
  readonly points: readonly GroundPoint[];
  readonly facts: SteelMarketFacts;
  readonly use: SteelUse | undefined;
  /** The walkways the design has: its stairs keep off them. */
  readonly walks: readonly SteelWalk[];
}): WalkDraft | null {
  const { site, on, points, facts, use, walks } = input;
  const roof = site.roofs.find((one) => one.id === on);
  if (roof === undefined) return null;
  const fits = walkKindsOf(roof, site.rows, facts.rules.headRoomM);
  const tall = site.rows.find(
    (row) =>
      row.on === on &&
      row.tall &&
      points.some((at) =>
        row.ring.some((p) => Math.hypot(p.east - at.east, p.north - at.north) <= NEAR_ROW_M),
      ),
  );
  const kind = walkKindFirst(fits, tall !== undefined);
  const start = walkStartOf(use, facts.walkway);
  const read = { ...walkUpFactsOf(site, facts, walks), walkway: facts.walkway, use };
  return walkDraftOf(read, roof, points, kind, {
    widthM: start.widthM,
    lowM: tall?.lowM ?? null,
    wayIn: null,
  });
}

/** How far a walkway runs from a row's edge, at its nearest. */
function awayFrom(ring: readonly GroundPoint[], line: readonly GroundPoint[]): number {
  const edge = [...ring, ...ring.slice(0, 1)];
  return Math.min(
    ...ring.map((corner) => walkNearestOn(line, corner).off),
    ...line.map((at) => walkNearestOn(edge, at).off),
  );
}

/** The row a walkway runs beside, by number: the nearest of its roof, where one is near. */
function rowBeside(site: WalkSite, on: string, line: readonly GroundPoint[]): readonly number[] {
  const [near] = site.rows
    .filter((row) => row.on === on)
    .map((row) => ({ number: row.number, away: awayFrom(row.ring, line) }))
    .filter(({ away }) => away <= NEAR_ROW_M)
    .sort((a, b) => a.away - b.away);
  return near === undefined ? [] : [near.number];
}

/**
 * Where each walkway runs, as its list and its sheet name it: as it was offered, else — drawn by hand
 * along no lane — the row it runs beside.
 */
export function walkWheresOf(
  walks: readonly SteelWalk[],
  site: WalkSite,
  room: LaneRoom,
): (walk: SteelWalk) => WalkWhere {
  const places = walkPlacesOf(walks, site, room);
  return (walk) =>
    places.get(walk.id) ?? {
      why: null,
      rows: rowBeside(site, walk.on, walk.line),
      door: false,
      ridge: false,
    };
}
