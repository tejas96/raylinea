import { FRONT } from './cable-ends';
import { addSpot, CABLE_OFF_M, type CableNet, clearOver, join, nearestTop } from './cable-net';
import type { CableRow } from './cable-panels';
import { type CableFloor, type CableSurfaces, dot, raised, times } from './cable-surfaces';
import {
  type CableTree,
  cableTreeOf,
  type SearchOnly,
  startOf,
  wayBack,
  wayTurned,
} from './cable-tree';
import type { CableWay, EarthedFrame } from './cables';
import type { StudioDocument } from './document';
import { roofPlaceOf } from './roof-kind';
import type { ModelPoint } from './roof-scene';
import { between, pointInside } from './roof-shape';
import { minus, plus } from './wiring-places';

/**
 * The earth wires of the frames. The steel of a frame carries the earth from one of its ends to the other,
 * so a wire comes to the frame nearest the pit and goes on from frame to frame. Then the other ends are
 * joined too, until no frame loses its earth where one wire comes off.
 */

/** A stretch of steel that is one piece for the earth: its two ends, and the panel rows it holds. */
export interface EarthFrame {
  readonly rows: readonly string[];
  readonly ends: readonly [ModelPoint, ModelPoint];
}

/** The two ends of a frame as points of the net; one that reaches no roof has none. */
export interface FrameJoints extends Pick<EarthFrame, 'ends'> {
  readonly nodes: readonly number[];
}

/** Two ends this near each other are joined straight over the roof. */
const NEAR_M = 4;
/** The roof is looked at this often under such a wire, and this far from it the wire hangs in the air or is in the roof. */
const LOOK_M = 0.25;
const OFF_M = 0.05;

/** The two ends of a row no steel is told for: its first and its last leg, or panel where none stands. */
function endsOfRow({ model, legs }: CableRow): EarthFrame['ends'] | null {
  const along = model.sides[0]?.along;
  if (along === undefined) return null;
  const feet = legs.flat().map(({ leg }) => ({ east: leg.east, north: leg.north, up: leg.footM }));
  const all = feet.length > 0 ? feet : model.panels.map(({ at }) => at);
  const [first] = all;
  if (first === undefined) return null;
  const far = (at: ModelPoint) => dot(at, along);
  return [
    all.reduce((a, b) => (far(b) < far(a) ? b : a), first),
    all.reduce((a, b) => (far(b) > far(a) ? b : a), first),
  ];
}

interface Joint {
  readonly node: number;
  readonly at: ModelPoint;
  /** On the roof under it. */
  readonly under: ModelPoint;
  readonly floor: CableFloor;
}

/** An end of a frame, joined to the roof it stands on. */
function jointOn(net: CableNet, floor: CableFloor, end: ModelPoint): Joint {
  const under = raised(end, floor.upAt(end) + CABLE_OFF_M);
  const at = end.up > under.up ? end : under;
  const node = addSpot(net, at);
  const flat = floor.normalAt(end);
  const top = nearestTop(net, floor.roof, end);
  const spot = net.spots[top ?? -1];
  if (top !== null && spot !== undefined) {
    const pieces = [
      { to: under, flat: FRONT },
      { to: spot, flat },
    ];
    join(net, node, top, flat, { pieces });
  }
  return { node, at, under, floor };
}

/** The square of the ground a place is in, `right` and `up` from it: a near end is in one of the nine round it. */
const squareOf = ({ east, north }: ModelPoint, right = 0, up = 0): string =>
  `${Math.floor(east / NEAR_M) + right}:${Math.floor(north / NEAR_M) + up}`;
const ROUND = [-1, 0, 1];

/** Straight from one end to another over the roof they stand on. */
function joinStraight(net: CableNet, { node, at, under, floor }: Joint, other: Joint): void {
  const flat = floor.normalAt(at);
  const pieces = [
    { to: under, flat: FRONT },
    { to: other.under, flat },
    { to: other.at, flat: FRONT },
  ];
  join(net, node, other.node, flat, { pieces });
}

/** A straight wire lies on the roof all the way: over no court, ridge or valley, and through nothing that stands there. */
function liesFlat(floor: CableFloor, a: ModelPoint, b: ModelPoint): boolean {
  const parts = Math.max(1, Math.ceil(between(a, b) / LOOK_M));
  const places = Array.from({ length: parts + 1 }, (_, i) =>
    plus(a, times(minus(b, a), i / parts)),
  );
  const [upA, upB] = [floor.upAt(a), floor.upAt(b)];
  return places.every((at, i) => {
    const straight = upA + ((upB - upA) * i) / parts;
    const on = pointInside(at, floor.corners) && Math.abs(floor.upAt(at) - straight) < OFF_M;
    return on && clearOver(floor, places[i - 1] ?? at, at);
  });
}

/** Joins the ends that stand near each other, straight where it can: over the net's own points it is longer. */
function joinNear(net: CableNet, joints: readonly Joint[]): void {
  const squares = new Map<string, Joint[]>();
  for (const joint of joints) {
    const { at, floor } = joint;
    ROUND.flatMap((right) => ROUND.flatMap((up) => squares.get(squareOf(at, right, up)) ?? []))
      .filter((other) => other.floor === floor && between(other.at, at) <= NEAR_M)
      .filter((other) => liesFlat(floor, at, other.at))
      .forEach((other) => {
        joinStraight(net, joint, other);
      });
    const key = squareOf(at);
    squares.set(key, [...(squares.get(key) ?? []), joint]);
  }
}

/** Every frame of a design with its two ends in the net: those the Structure step told, and a row it told nothing of. */
export function frameJoints(
  document: StudioDocument,
  {
    net,
    surfaces,
    rowOf,
  }: {
    readonly net: CableNet;
    readonly surfaces: CableSurfaces;
    readonly rowOf: (id: string) => CableRow | null;
  },
  told: readonly EarthFrame[],
): readonly FrameJoints[] {
  const rows = new Map((document.panels?.rows ?? []).map((row) => [row.id, row]));
  const known = new Set(told.flatMap((frame) => frame.rows));
  const own = [...rows.keys()].flatMap((id): EarthFrame[] => {
    const row = known.has(id) ? null : rowOf(id);
    const ends = row === null ? null : endsOfRow(row);
    return ends === null ? [] : [{ rows: [id], ends }];
  });
  const all: Joint[] = [];
  const frames = [...told, ...own].flatMap(({ rows: ids, ends }): FrameJoints[] => {
    const row = ids.map((id) => rows.get(id)).find((each) => each !== undefined);
    if (row === undefined) return [];
    const roof = roofPlaceOf(document, row.on);
    const floor = surfaces.floors.find((each) => each.roof === roof);
    if (floor === undefined) return [{ ends, nodes: [] }];
    const joints = ends.map((end) => jointOn(net, floor, end));
    all.push(...joints);
    return [{ ends, nodes: joints.map(({ node }) => node) }];
  });
  joinNear(net, all);
  return frames;
}

/** A group of points that hang together, once a wire reached it. */
interface Reached {
  readonly group: number;
  /** The point of it the wire came to. */
  readonly node: number;
  /** The group the wire came from; `null`: from the start. */
  readonly from: number | null;
  /** From it to there. */
  readonly way: CableWay;
}

/**
 * Wires from a point to every group, each from the nearest thing that is reached already; in that order.
 * `more`: what a step costs more than its own.
 */
export function wiresTo(
  net: CableNet,
  from: number,
  groups: readonly (readonly number[])[],
  more: SearchOnly['more'] = () => 0,
): readonly Reached[] {
  const groupOf = new Map(groups.flatMap((nodes, i) => nodes.map((node) => [node, i] as const)));
  const reached = new Map<number, Reached>();
  const startsAt = (node: number, tree: Pick<CableTree, 'far' | 'back'>) => {
    const group = groupOf.get(node);
    if (group === undefined || reached.has(group)) return [];
    const way = wayBack(net, tree, node);
    if (way === null) return [];
    const before = groupOf.get(startOf(tree, node)) ?? null;
    reached.set(group, { group, node, from: before, way });
    return groups[group] ?? [];
  };
  cableTreeOf(net, from, { startsAt, more });
  return [...reached.values()];
}

/** The nearest point that may be the end of a wire from a point, with the way there. */
export function nearestOf(net: CableNet, from: number, may: (node: number) => boolean) {
  const tree = cableTreeOf(net, from, { until: may });
  const way = tree.ended === null ? null : wayBack(net, tree, tree.ended);
  return tree.ended === null || way === null ? null : { node: tree.ended, way: wayTurned(way) };
}

/**
 * Where each group stands in the tree of its wires: a number of its own, and all that hangs on it has the
 * numbers from there up to `end`.
 */
function placesInTree(wires: readonly Reached[]): ReadonlyMap<number, { at: number; end: number }> {
  const size = new Map<number | null, number>();
  for (const { group, from } of [...wires].reverse()) {
    const own = (size.get(group) ?? 0) + 1;
    size.set(group, own);
    size.set(from, (size.get(from) ?? 0) + own);
  }
  const next = new Map<number | null, number>([[null, 0]]);
  return new Map(
    wires.map(({ group, from }) => {
      const at = next.get(from) ?? 0;
      const end = at + (size.get(group) ?? 1);
      next.set(from, end);
      next.set(group, at + 1);
      return [group, { at, end }];
    }),
  );
}

/** A wire with the point of the net it goes down to; `null`: it ends at another frame. */
export interface LedDown {
  readonly way: CableWay;
  readonly ends: number | null;
}

/** The wires of the frames, and the steel of each with what it is worth to the earth. */
export function frameWires(
  net: CableNet,
  frames: readonly FrameJoints[],
  /** The pit the first way goes down to, and the one of the second: the same where one pit is all. */
  pits: { readonly first: number; readonly second: number },
): { readonly ways: readonly LedDown[]; readonly steel: readonly EarthedFrame[] } {
  const wires = wiresTo(
    net,
    pits.first,
    frames.map(({ nodes }) => nodes),
  );
  const places = placesInTree(wires);
  const frameOf = new Map(
    frames.flatMap(({ nodes }, i) => nodes.map((node) => [node, i] as const)),
  );
  const placeOf = (node: number) => places.get(frameOf.get(node) ?? -1);
  const ways = wires.map(
    ({ way, from }): LedDown => ({ way, ends: from === null ? pits.first : null }),
  );
  /** The second wires, by the places they join; a pit has none. */
  const more: (readonly [number, number])[] = [];
  // From the last frame back: a wire of one that hangs on another is the other's second way too.
  for (const { group, node } of [...wires].reverse()) {
    const mine = places.get(group);
    if (mine === undefined) continue;
    const hangsOn = (at: number) => at >= mine.at && at < mine.end;
    if (more.some(([a, b]) => hangsOn(a) !== hangsOn(b))) continue;
    const other = frames[group]?.nodes.find((each) => each !== node) ?? node;
    const found = nearestOf(net, other, (each) => {
      const there = placeOf(each);
      return each === pits.second || (there !== undefined && !hangsOn(there.at));
    });
    if (found === null) continue;
    ways.push({ way: found.way, ends: found.node === pits.second ? pits.second : null });
    more.push([mine.at, placeOf(found.node)?.at ?? -1]);
  }
  return { ways, steel: frames.map(({ ends }, i) => ({ ends, lost: !places.has(i) })) };
}
