import { sharedInAreas } from './wiring-maker-areas';
import type { MakerBox } from './wiring-maker-box';
import {
  type GroupSize,
  kwOf,
  leastOn,
  type MakerRoof,
  type Piece,
  type Share,
} from './wiring-maker-pieces';

/**
 * Which part of a roof each inverter takes (`T-M05-006`), in three simple ways: one area each; a part of
 * every way the panels look, each; or each on one way only. Every inverter takes its part by its kW, so
 * a 15 kW one gets one and a half times what a 10 kW one gets.
 */

const HAIR = 1e-9;

/** The box that gives or takes the next panel: the one it leaves the most even. */
function nextToChange(
  out: readonly number[],
  boxes: readonly MakerBox[],
  leasts: readonly number[],
  by: 1 | -1,
): number {
  let to = -1;
  let toLoad = 0;
  for (const [i, { shareKw }] of boxes.entries()) {
    const has = out[i] ?? 0;
    if (by < 0 && has <= (leasts[i] ?? 0)) continue;
    const load = (has + by) / shareKw;
    const evener = by > 0 ? load < toLoad - HAIR : load > toLoad + HAIR;
    if (to < 0 || evener) {
      to = i;
      toLoad = load;
    }
  }
  return to;
}

/** The panels of one group over some boxes, by their kW, each at least one string; `null` where too few. */
function split(group: GroupSize, boxes: readonly MakerBox[]): readonly number[] | null {
  if (boxes.length === 0) return [];
  const kw = kwOf(boxes);
  const leasts = boxes.map((box) => leastOn(box, group.sort));
  if (leasts.reduce((sum, least) => sum + least, 0) > group.panels) return null;
  const out = boxes.map(({ shareKw }, i) =>
    Math.max(leasts[i] ?? 0, Math.floor((group.panels * shareKw) / kw)),
  );
  let rest = group.panels - out.reduce((sum, n) => sum + n, 0);
  while (rest !== 0) {
    const by = rest > 0 ? 1 : -1;
    const to = nextToChange(out, boxes, leasts, by);
    if (to < 0) return null;
    out[to] = (out[to] ?? 0) + by;
    rest -= by;
  }
  return out;
}

/** Shares being made: what each box has, and how full that makes it. */
function sharing({ groups, boxes }: MakerRoof) {
  const pieces: Piece[][] = boxes.map(() => []);
  const load = boxes.map(() => 0);
  return {
    pieces,
    put: (box: number, group: number, panels: number) => {
      pieces[box]?.push({ group, panels });
      const kw = boxes[box]?.shareKw ?? 1;
      load[box] = (load[box] ?? 0) + (panels * (groups[group]?.weight ?? 1)) / kw;
    },
    /** Boxes, the emptiest first. */
    emptiest: () => [...boxes.keys()].sort((a, b) => (load[a] ?? 0) - (load[b] ?? 0)),
  };
}

/** Each box takes its part of every way the panels look. */
function sharedByWay(roof: MakerRoof): Share {
  const { pieces, put, emptiest } = sharing(roof);
  for (const [g, group] of roof.groups.entries()) {
    const order = emptiest();
    const cut = split(
      group,
      order.flatMap((u) => roof.boxes[u] ?? []),
    );
    if (cut === null) put(order[0] ?? 0, g, group.panels);
    else for (const [i, u] of order.entries()) put(u, g, cut[i] ?? 0);
  }
  return pieces;
}

/** The group a box stands on best, beside those that stand there: where the panels are the most for the kW. */
function groupFor(
  box: MakerBox,
  groups: readonly GroupSize[],
  on: readonly (readonly MakerBox[])[],
): number | null {
  let to: { group: number; load: number; panels: number } | null = null;
  for (const [g, group] of groups.entries()) {
    const stand = on[g] ?? [];
    const least = [...stand, box].reduce((sum, each) => sum + leastOn(each, group.sort), 0);
    if (least > group.panels) continue;
    const panels = group.panels * group.weight;
    const load = stand.length === 0 ? Number.POSITIVE_INFINITY : panels / kwOf(stand);
    const fuller = to === null || load > to.load || (load === to.load && panels > to.panels);
    if (fuller) to = { group: g, load, panels };
  }
  return to?.group ?? null;
}

/** Which boxes stand on each group, the biggest box first; `null` where one finds no place. */
function boxesByGroup({ groups, boxes }: MakerRoof): readonly (readonly number[])[] | null {
  const on: number[][] = groups.map(() => []);
  const stand: MakerBox[][] = groups.map(() => []);
  const order = [...boxes.entries()].sort(([, a], [, b]) => b.shareKw - a.shareKw);
  for (const [u, box] of order) {
    const to = groupFor(box, groups, stand);
    if (to === null) return null;
    on[to]?.push(u);
    stand[to]?.push(box);
  }
  return on;
}

/** Each box stays on one way; a way with no box goes to the emptiest that has an input free. */
function sharedApart(roof: MakerRoof): Share | null {
  const on = boxesByGroup(roof);
  if (on === null) return null;
  const { pieces, put, emptiest } = sharing(roof);
  const cuts = roof.groups.map((group, g) =>
    split(
      group,
      (on[g] ?? []).flatMap((u) => roof.boxes[u] ?? []),
    ),
  );
  if (cuts.includes(null)) return null;
  for (const [g, stand] of on.entries()) {
    for (const [i, u] of stand.entries()) put(u, g, cuts[g]?.[i] ?? 0);
  }
  const hasFree = (u: number) => (pieces[u]?.length ?? 0) < (roof.boxes[u]?.inputCount ?? 0);
  for (const [g, { panels }] of roof.groups.entries()) {
    if ((on[g] ?? []).length > 0) continue;
    const order = emptiest();
    put(order.find(hasFree) ?? order[0] ?? 0, g, panels);
  }
  return pieces;
}

const WAYS = [sharedInAreas, sharedByWay, sharedApart] as const;

/** The simple shares of a roof over some boxes; one box takes it all. */
export function simpleShares(roof: MakerRoof): readonly Share[] {
  if (roof.boxes.length === 1) {
    return [[roof.groups.map(({ panels }, group) => ({ group, panels }))]];
  }
  return [...sharesByBuilding(roof), ...WAYS.map((way) => way(roof))].filter(
    (share) => share !== null,
  );
}

/** The boxes of each building, by the kW of its panels: the building with the most for its boxes is next. */
function boxesByBuilding({ groups, boxes }: MakerRoof): ReadonlyMap<number, readonly number[]> {
  const load = new Map<number, number>();
  for (const { building, panels, weight } of groups) {
    load.set(building, (load.get(building) ?? 0) + panels * weight);
  }
  const on = new Map<number, { boxes: number[]; kw: number }>(
    [...load.keys()].map((building) => [building, { boxes: [], kw: 0 }]),
  );
  const order = [...boxes.entries()].sort(([, a], [, b]) => b.shareKw - a.shareKw);
  for (const [u, { shareKw }] of order) {
    const fullest = [...on].sort(
      ([a, one], [b, other]) =>
        (load.get(b) ?? 0) / (other.kw + shareKw) - (load.get(a) ?? 0) / (one.kw + shareKw),
    )[0]?.[1];
    fullest?.boxes.push(u);
    if (fullest !== undefined) fullest.kw += shareKw;
  }
  return new Map([...on].map(([building, { boxes: list }]) => [building, list]));
}

/** Each box on one building alone, where there are as many boxes as buildings. */
function sharesByBuilding(roof: MakerRoof): readonly Share[] {
  const on = boxesByBuilding(roof);
  if (on.size < 2 || [...on.values()].some((boxes) => boxes.length === 0)) return [];
  return WAYS.flatMap((way) => {
    const share: (readonly Piece[])[] = roof.boxes.map(() => []);
    for (const [building, boxes] of on) {
      const own = [...roof.groups.entries()].filter(([, group]) => group.building === building);
      const part = {
        groups: own.map(([, group]) => group),
        boxes: boxes.flatMap((u) => roof.boxes[u] ?? []),
      };
      const shared = way(part);
      if (shared === null) return [];
      for (const [i, u] of boxes.entries()) {
        share[u] = (shared[i] ?? []).map(({ group, panels }) => ({
          group: own[group]?.[0] ?? 0,
          panels,
        }));
      }
    }
    return [share];
  });
}
