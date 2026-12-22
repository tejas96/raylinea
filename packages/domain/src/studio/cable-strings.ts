import type { CableEnd } from './cable-ends';
import { bendNodes, type CableGoal, goalByNodes, goalFromRoof, goalOf } from './cable-goals';
import { type CableNet, farBetween } from './cable-net';
import { alongRow, type CableRow, panelDown } from './cable-panels';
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

/** Two panels whose middles stand this near are joined by their own leads. */
const OWN_LEADS_M = 2.5;

/** What a router keeps while it works. */
export interface Routing {
  readonly net: CableNet;
  readonly surfaces: CableSurfaces;
  readonly rowOf: (id: string) => CableRow | null;
}

/** The way between two panels of different rows: down a leg, over the roof and up again. */
function jumpOf({ net, surfaces, rowOf }: Routing, a: PanelAt, b: PanelAt): CableWay | null {
  const [one, other] = [rowOf(a.row), rowOf(b.row)];
  if (one === null || other === null) return null;
  if (one === other) return alongRow(one, a.cell, b.cell);
  const to = other.spots.get(b.cell);
  if (to === undefined) return null;
  const nearTo = (spot: ModelPoint) => (node: number) => {
    const at = net.spots[node];
    return at === undefined ? Number.POSITIVE_INFINITY : farBetween(at, spot);
  };
  const down = panelDown(net, surfaces, one, a, nearTo(to));
  const start = net.spots[down?.node ?? -1];
  if (down === null || start === undefined) return null;
  const up = panelDown(net, surfaces, other, b, nearTo(start));
  if (up === null) return null;
  const between = wayBack(net, cableTreeOf(net, up.node, { until: down.node }), down.node);
  return between === null ? null : wayThen(wayThen(down.way, between), wayTurned(up.way));
}

function jumpsOf(routing: Routing, panels: readonly PanelAt[]): readonly CableWay[] {
  return panels.flatMap((panel, i): CableWay[] => {
    const next = panels[i + 1];
    if (next === undefined) return [];
    const way = jumpOf(routing, panel, next);
    const own = panel.row === next.row && way !== null && wayLengthM(way) < OWN_LEADS_M;
    return way === null || own ? [] : [wayStraight(way)];
  });
}

/** The way from one end of a string to its inverter. */
function endWay(
  { net, surfaces, rowOf }: Routing,
  panel: PanelAt,
  goal: CableGoal,
  into: CableWay,
): CableWay | null {
  const row = rowOf(panel.row);
  const down = row === null ? null : panelDown(net, surfaces, row, panel, goal.farOf);
  const on = down === null ? null : goal.wayFrom(down.node);
  return down === null || on === null ? null : wayStraight(wayThen(wayThen(down.way, on), into));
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
    const panels = panelsOfRuns(string.runs);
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
  const ends = [first, last].flatMap((panel) => endWay(routing, panel, goal, into) ?? []);
  if (ends.length < 2) return null;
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
