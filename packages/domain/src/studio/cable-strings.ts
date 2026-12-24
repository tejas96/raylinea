import type { CableEnd } from './cable-ends';
import { bendNodes, type CableGoal, goalByNodes, goalFromRoof, goalOf } from './cable-goals';
import { type CableNet, farBetween } from './cable-net';
import { alongRow, type CableRow, leadsJoin, panelDown } from './cable-panels';
import type { CableSurfaces } from './cable-surfaces';
import {
  type CableTree,
  cableTreeOf,
  wayBack,
  wayStraight,
  wayThen,
  wayTurned,
} from './cable-tree';
import { type CableWay, type StringCable, wayLengthM } from './cables';
import type { ModelPoint } from './roof-scene';
import { endsOnBox, type StudioWiring, type WiredString } from './wiring';
import type { StringId } from './wiring-ids';
import { type PanelAt, panelsOfRuns } from './wiring-runs';

/**
 * The cable of each string: from its two ends to its inverter, and between two of its panels that
 * stand on different rows.
 */

/** What a router keeps while it works. */
export interface Routing {
  readonly net: CableNet;
  readonly surfaces: CableSurfaces;
  readonly rowOf: (id: string) => CableRow | null;
}

/** How far each point of the net lies from a spot, straight. */
const nearTo =
  ({ spots }: CableNet, spot: ModelPoint) =>
  (node: number): number => {
    const at = spots[node];
    return at === undefined ? Number.POSITIVE_INFINITY : farBetween(at, spot);
  };

/** A cable's way, and the part of it that lies off the frames, as the net has it; `null`: it stays on one. */
interface Laid {
  readonly way: CableWay;
  readonly off: CableWay | null;
}

/** The way between two panels of different rows: down a leg, over the roof and up again. */
function jumpOf({ net, surfaces, rowOf }: Routing, a: PanelAt, b: PanelAt): Laid | null {
  const [one, other] = [rowOf(a.row), rowOf(b.row)];
  if (one === null || other === null) return null;
  if (one === other) {
    const way = alongRow(one, a.cell, b.cell);
    return way === null ? null : { way, off: null };
  }
  const to = other.spots.get(b.cell);
  if (to === undefined) return null;
  const down = panelDown(net, surfaces, one, a, nearTo(net, to));
  const start = net.spots[down?.node ?? -1];
  if (down === null || start === undefined) return null;
  const up = panelDown(net, surfaces, other, b, nearTo(net, start));
  if (up === null) return null;
  const between = wayBack(net, cableTreeOf(net, up.node, { until: down.node }), down.node);
  if (between === null) return null;
  return { way: wayThen(wayThen(down.way, between), wayTurned(up.way)), off: between };
}

/** A way between two panels that follow each other; `own`: their own leads reach. */
interface Jump extends Laid {
  readonly own: boolean;
}

/** The ways between a string's panels, `null` for one that finds none. */
function jumpsOf(
  routing: Routing,
  panels: readonly PanelAt[],
  line: boolean,
): readonly (Jump | null)[] {
  return panels.flatMap((panel, i): (Jump | null)[] => {
    const next = panels[i + 1];
    if (next === undefined) return [];
    const leads =
      panel.row === next.row && leadsJoin(routing.rowOf(panel.row), panel.cell, next.cell);
    // A string's panels join by their own leads there; a line of small inverters is one cable along them all.
    if (leads && !line) return [];
    const jump = jumpOf(routing, panel, next);
    return [jump === null ? null : { ...jump, way: wayStraight(jump.way), own: leads }];
  });
}

/** An end of a string on its way: where its cable meets the roof, and how it goes from there. */
interface EndWay {
  readonly panel: PanelAt;
  /** Its point of the net. */
  readonly node: number;
  readonly way: CableWay;
  /** From that point on to the inverter. */
  readonly on: CableWay;
}

/** The way from one end of a string to its inverter. */
function endWay(
  { net, surfaces, rowOf }: Routing,
  panel: PanelAt,
  goal: CableGoal,
  into: CableWay,
): EndWay | null {
  const row = rowOf(panel.row);
  const down = row === null ? null : panelDown(net, surfaces, row, panel, goal.farOf);
  const rest = down === null ? null : goal.wayFrom(down.node);
  if (down === null || rest === null) return null;
  const on = wayThen(rest, into);
  return { panel, node: down.node, way: wayStraight(wayThen(down.way, on)), on };
}

/** The way of a string's other end: to the end that leads, along the row or over the roof, and on beside it. */
function wayBeside(
  routing: Routing,
  { panel, node, way, on }: EndWay,
  other: PanelAt,
): Laid | null {
  const { net, surfaces, rowOf } = routing;
  const row = rowOf(other.row);
  if (row === null) return null;
  if (row === rowOf(panel.row)) {
    const along = other.cell === panel.cell ? null : alongRow(row, other.cell, panel.cell);
    return { way: along === null ? way : wayStraight(wayThen(along, way)), off: null };
  }
  const spot = net.spots[node];
  const down = spot === undefined ? null : panelDown(net, surfaces, row, other, nearTo(net, spot));
  if (down === null) return null;
  const between = wayBack(net, cableTreeOf(net, node, { until: down.node }), down.node);
  if (between === null) return null;
  return { way: wayStraight(wayThen(wayThen(down.way, between), on)), off: between };
}

/** The end of a string that is nearer to where its cable goes; `null` where one of the two has no way. */
function nearerEnd(
  routing: Routing,
  { first, last }: Pick<StringEnds, 'first' | 'last'>,
  goal: CableGoal,
  into: CableWay,
): { readonly near: EndWay; readonly isFirst: boolean } | null {
  const [one, other] = [first, last].map((panel) => endWay(routing, panel, goal, into));
  if (one == null || other == null) return null;
  const isFirst = wayLengthM(one.way) <= wayLengthM(other.way);
  return { near: isFirst ? one : other, isFirst };
}

/** A string with its panels, and the roof its first panel stands on. */
export interface StringEnds {
  readonly string: WiredString;
  readonly panels: readonly PanelAt[];
  readonly first: PanelAt;
  readonly last: PanelAt;
  readonly roof: number;
}

export function stringEnds(
  { rowOf }: Routing,
  strings: readonly WiredString[],
): readonly StringEnds[] {
  return strings.flatMap((string): StringEnds[] => {
    // One the row does not have is read as not there, as the rest of the wiring reads it.
    const panels = panelsOfRuns(string.runs).filter(
      ({ row, cell }) => rowOf(row)?.spots.has(cell) !== false,
    );
    const [first, last] = [panels[0], panels.at(-1)];
    if (first === undefined || last === undefined) return [];
    return [{ string, panels, first, last, roof: rowOf(first.row)?.roof ?? -1 }];
  });
}

/** A string's cable, and its ways off the frames. */
export interface StringLaid {
  readonly cable: StringCable;
  readonly off: readonly CableWay[];
}

const metresOf = (ways: readonly CableWay[]): number =>
  ways.reduce((sum, way) => sum + wayLengthM(way), 0);

/**
 * One string's cable; `null` where it has no way. Its two ends run side by side all the way, so lightning finds
 * no wide loop: the nearer end leads, and the other one comes to it first. A line of small inverters is one
 * cable, from its last panel on and along all of them: it goes down at the end that is nearer.
 */
function stringCable(
  routing: Routing,
  { string, panels, first, last }: StringEnds,
  goal: CableGoal,
  into: CableWay,
): StringLaid | null {
  const lead = nearerEnd(routing, { first, last }, goal, into);
  if (lead === null) return null;
  const { near, isFirst } = lead;
  const { id, to } = string;
  const between = jumpsOf(routing, panels, !endsOnBox(to));
  const all = between.filter((jump) => jump !== null);
  const jumpsLost = between.length - all.length;
  const jumps = all.filter(({ own }) => !own).map(({ way }) => way);
  const over = all.flatMap(({ off }) => off ?? []);
  if (!endsOnBox(to)) {
    const metres = metresOf([near.way, ...all.map(({ way }) => way)]);
    const cable = { string: id, box: null, ends: [near.way], jumps, jumpsLost };
    return { cable: { ...cable, metres, longestM: metres }, off: [near.on, ...over] };
  }
  const beside = wayBeside(routing, near, isFirst ? last : first);
  if (beside === null) return null;
  const ends = isFirst ? [near.way, beside.way] : [beside.way, near.way];
  const longestM = Math.max(...ends.map(wayLengthM));
  const metres = metresOf([...ends, ...jumps]);
  return {
    cable: { string: id, box: to.box, ends, jumps, jumpsLost, metres, longestM },
    // Both its cables take the way on from the end that leads.
    off: [near.on, near.on, ...(beside.off === null ? [] : [beside.off]), ...over],
  };
}

/** The bent cables of a wiring as points of the net, by their names. */
export function bendsOf(
  { net, surfaces }: Routing,
  { bends = [] }: StudioWiring,
  onGround: number[],
): ReadonlyMap<string, readonly number[]> {
  return new Map(
    bends
      .filter(({ points }) => points.length > 0)
      .map(({ cable, points }) => [cable, bendNodes(net, surfaces, points, onGround)]),
  );
}

/** What a box's strings are routed with. */
interface BoxRoute {
  readonly end: CableEnd;
  readonly tree: CableTree;
  readonly bends: ReadonlyMap<string, readonly number[]>;
}

/** The cables of the strings on one box, roof by roof. */
export function cablesOnBox(
  routing: Routing,
  ends: readonly StringEnds[],
  { end, tree, bends }: BoxRoute,
): ReadonlyMap<StringId, StringLaid | null> {
  const { net, surfaces, rowOf } = routing;
  const made = new Map<StringId, StringLaid | null>();
  const straight = goalOf(net, tree);
  for (const roof of new Set(ends.map((each) => each.roof))) {
    const here = ends.filter((each) => each.roof === roof);
    const starts = here.flatMap(({ first, last }) =>
      [first, last].flatMap((panel) => {
        const row = rowOf(panel.row);
        const down = row === null ? null : panelDown(net, surfaces, row, panel, straight.farOf);
        return down?.node ?? [];
      }),
    );
    const id = surfaces.floors.find((floor) => floor.roof === roof)?.id ?? '';
    const to = here[0]?.string.to;
    const pulled = to !== undefined && endsOnBox(to) ? bends.get(`way:${to.box}:${id}`) : undefined;
    const goal =
      pulled === undefined
        ? goalFromRoof(net, tree, net.tops.get(roof), starts)
        : goalByNodes(net, pulled, straight);
    for (const each of here) {
      const own = bends.get(`string:${each.string.id}`);
      const by = own === undefined ? goal : goalByNodes(net, own, straight);
      made.set(each.string.id, stringCable(routing, each, by, end.into));
    }
  }
  return made;
}
