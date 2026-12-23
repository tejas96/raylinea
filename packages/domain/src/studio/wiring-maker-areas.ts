import type { MakerBox } from './wiring-maker-box';
import {
  inBand,
  kwOf,
  leastOn,
  type MakerRoof,
  type Piece,
  type Share,
  weighed,
} from './wiring-maker-pieces';

/**
 * One area of a roof for each inverter (`T-M05-006`): the panels in the order a string walks them, cut
 * near each inverter's even part, where its strings come out whole.
 */

/** How far from its even part a box is looked at for a better cut: this share of it, or this many panels. */
const LOOK = { share: 0.3, least: 3, settled: 6 };
/** What a cut costs: a panel left out, then a panel short of half a string; a panel off the even part is 1. */
const COST = { left: 1000, short: 10 };

/** The panels not given yet, taken from the first group on. */
function pile(roof: MakerRoof) {
  const rest = roof.groups.map(({ panels }) => panels);
  return {
    rest,
    take: (count: number): readonly Piece[] => {
      const pieces: Piece[] = [];
      let need = count;
      for (const [group, has] of rest.entries()) {
        const panels = Math.min(need, has);
        if (panels <= 0) continue;
        pieces.push({ group, panels });
        need -= panels;
      }
      return pieces;
    },
    /** How many panels weigh as much as `goal`. */
    countFor: (goal: number): number => {
      let left = goal;
      let count = 0;
      for (const [g, has] of rest.entries()) {
        const weight = roof.groups[g]?.weight ?? 1;
        const panels = Math.min(has, left / weight);
        count += panels;
        left -= panels * weight;
      }
      return Math.round(count);
    },
  };
}

/** Each number near `goal`, the nearest first, and of two as near the smaller. */
const near = (
  goal: number,
  wide: number,
): readonly { readonly count: number; readonly off: number }[] =>
  Array.from({ length: wide * 2 + 1 }, (_, i) => {
    const off = Math.ceil(i / 2);
    return { count: goal + (i % 2 === 1 ? -off : off), off };
  });

/** Each box takes one area: the panels in their order, cut where the strings come out whole. */
export function sharedInAreas(roof: MakerRoof): Share | null {
  const { groups, boxes } = roof;
  const { rest, take, countFor } = pile(roof);
  const costOf = (box: MakerBox, pieces: readonly Piece[], off: number): number => {
    const fit = box.fit(
      pieces.map(({ group, panels }) => ({ sort: groups[group]?.sort ?? 0, panels })),
    );
    const end = pieces.at(-1);
    // What the last group keeps for the next box: too few for a string, they are as good as left out.
    const over = end === undefined ? 0 : (rest[end.group] ?? 0) - end.panels;
    const small = over < leastOn(box, groups[end?.group ?? 0]?.sort ?? 0) ? over : 0;
    return (fit.left + small) * COST.left + fit.short * COST.short + off;
  };
  /** The parts near `goal` that may be a box's, of `left` panels; the boxes after it need `floor` of them. */
  const partsNear = (box: MakerBox, goalLoad: number, left: number, floor: number) => {
    const goal = countFor(goalLoad);
    const held = inBand(box, goalLoad);
    return near(goal, Math.max(LOOK.least, Math.ceil(goal * LOOK.share))).flatMap(
      ({ count, off }) => {
        if (count < 1 || count > left) return [];
        const pieces = take(count);
        const may = left - count >= floor && (!held || inBand(box, weighed(roof, pieces)));
        return off === 0 || may ? [{ pieces, off }] : [];
      },
    );
  };
  const partFor = (box: MakerBox, goalLoad: number, left: number, floor: number) => {
    let best: { readonly cost: number; readonly pieces: readonly Piece[] } | null = null;
    for (const { pieces, off } of partsNear(box, goalLoad, left, floor)) {
      const cost = costOf(box, pieces, off);
      if (best === null || cost < best.cost) best = { cost, pieces };
      if (off > LOOK.settled && best.cost < COST.short) break;
    }
    return best?.pieces ?? null;
  };
  const out: (readonly Piece[])[] = [];
  let left = rest.reduce((sum, panels) => sum + panels, 0);
  let load = weighed(roof, take(left));
  let kw = kwOf(boxes);
  let floor = boxes.reduce((sum, { least }) => sum + least, 0);
  for (const [u, box] of boxes.entries()) {
    const goal = (load * box.shareKw) / kw;
    kw -= box.shareKw;
    floor -= box.least;
    const pieces = u === boxes.length - 1 ? take(left) : partFor(box, goal, left, floor);
    if (pieces === null) return null;
    for (const { group, panels } of pieces) {
      rest[group] = (rest[group] ?? 0) - panels;
      left -= panels;
    }
    load -= weighed(roof, pieces);
    out.push(pieces);
  }
  return out;
}
