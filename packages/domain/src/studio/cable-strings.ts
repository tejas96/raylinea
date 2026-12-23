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
import { endsOnBox, type StringOnBox, type StudioWiring, type WiredString } from './wiring';
import type { StringId } from './wiring-ids';
import { type PanelAt, panelsOfRuns } from './wiring-runs';

/**
 * The cable of each string (`T-M05-006`): from its two ends to its inverter, and between two of its panels that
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

/** The way between two panels of different rows: down a leg, over the roof and up again. */
function jumpOf({ net, surfaces, rowOf }: Routing, a: PanelAt, b: PanelAt): CableWay | null {
  const [one, other] = [rowOf(a.row), rowOf(b.row)];
  if (one === null || other === null) return null;
  if (one === other) return alongRow(one, a.cell, b.cell);
  const to = other.spots.get(b.cell);
  if (to === undefined) return null;
  const down = panelDown(net, surfaces, one, a, nearTo(net, to));
  const start = net.spots[down?.node ?? -1];
  if (down === null || start === undefined) return null;
  const up = panelDown(net, surfaces, other, b, nearTo(net, start));
  if (up === null) return null;
  const between = wayBack(net, cableTreeOf(net, up.node, { until: down.node }), down.node);
  return between === null ? null : wayThen(wayThen(down.way, between), wayTurned(up.way));
}

function jumpsOf(routing: Routing, panels: readonly PanelAt[]): readonly CableWay[] {
  return panels.flatMap((panel, i): CableWay[] => {
    const next = panels[i + 1];
    if (next === undefined) return [];
    if (panel.row === next.row && leadsJoin(routing.rowOf(panel.row), panel.cell, next.cell)) {
      return [];
    }
    const way = jumpOf(routing, panel, next);
    return way === null ? [] : [wayStraight(way)];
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
function wayBeside(routing: Routing, { panel, node, way, on }: EndWay, other: PanelAt) {
  const { net, surfaces, rowOf } = routing;
  const row = rowOf(other.row);
  if (row === null) return null;
  if (row === rowOf(panel.row)) {
    const along = other.cell === panel.cell ? null : alongRow(row, other.cell, panel.cell);
    return along === null ? way : wayStraight(wayThen(along, way));
  }
  const spot = net.spots[node];
  const down = spot === undefined ? null : panelDown(net, surfaces, row, other, nearTo(net, spot));
  if (down === null) return null;
  const between = wayBack(net, cableTreeOf(net, node, { until: down.node }), down.node);
  return between === null ? null : wayStraight(wayThen(wayThen(down.way, between), on));
}

/**
 * The two cables of a string to its inverter, first end and last: they run side by side all the way, so
 * lightning finds no wide loop. The end that is nearer leads, and the other one comes to it first.
 */
function endWays(
  routing: Routing,
  { first, last }: Pick<StringEnds, 'first' | 'last'>,
  goal: CableGoal,
  into: CableWay,
): readonly CableWay[] | null {
  const [one, other] = [first, last].map((panel) => endWay(routing, panel, goal, into));
  if (one == null || other == null) return null;
  const leads = wayLengthM(one.way) <= wayLengthM(other.way);
  const near = leads ? one : other;
  const beside = wayBeside(routing, near, leads ? last : first);
  if (beside === null) return null;
  return leads ? [near.way, beside] : [beside, near.way];
}

type StringHere = WiredString & { readonly to: StringOnBox };

/** A string with its panels, and the roof its first panel stands on. */
export interface StringEnds {
  readonly string: StringHere;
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
    const { to } = string;
    // One the row does not have is read as not there, as the rest of the wiring reads it.
    const panels = panelsOfRuns(string.runs).filter(
      ({ row, cell }) => rowOf(row)?.spots.has(cell) !== false,
    );
    const [first, last] = [panels[0], panels.at(-1)];
    if (!endsOnBox(to) || first === undefined || last === undefined) return [];
    const roof = rowOf(first.row)?.roof ?? -1;
    return [{ string: { ...string, to }, panels, first, last, roof }];
  });
}

/** One string's cable; `null` where it has no way. */
function stringCable(
  routing: Routing,
  { string, panels, first, last }: StringEnds,
  goal: CableGoal,
  into: CableWay,
): StringCable | null {
  const ends = endWays(routing, { first, last }, goal, into);
  if (ends === null) return null;
  const jumps = jumpsOf(routing, panels);
  const lengths = ends.map(wayLengthM);
  const metres = [...lengths, ...jumps.map(wayLengthM)].reduce((sum, each) => sum + each, 0);
  const longestM = Math.max(...lengths);
  return { string: string.id, box: string.to.box, ends, jumps, metres, longestM };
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
): ReadonlyMap<StringId, StringCable | null> {
  const { net, surfaces, rowOf } = routing;
  const made = new Map<StringId, StringCable | null>();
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
    const box = here[0]?.string.to.box;
    const pulled = bends.get(`way:${box}:${id}`);
    const goal =
      pulled === undefined
        ? goalFromRoof(net, tree, net.tops.get(roof), starts)
        : goalByNodes(net, pulled, straight);
    for (const each of here) {
      const own = bends.get(`string:${each.string.id}`);
      const to = own === undefined ? goal : goalByNodes(net, own, straight);
      made.set(each.string.id, stringCable(routing, each, to, end.into));
    }
  }
  return made;
}
