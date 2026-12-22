import { type MakerBox, panelKw } from './wiring-maker-box';
import {
  type PanelGroup,
  type PlacedPanel,
  type RoofPanels,
  stepsOfWalk,
} from './wiring-maker-groups';
import { mendedShare, shareCost } from './wiring-maker-mend';
import type { GroupSize, MakerRoof, Piece, Share } from './wiring-maker-pieces';
import { simpleShares } from './wiring-maker-shares';

/**
 * The wiring maker (`T-M05-006`): the panels of a roof on some inverters. First each inverter gets its
 * part of the roof, then the part is cut into strings. It never says no for a number of inverters that
 * can stand: where not every one can be inside its band, the most even way wins.
 */

/** Why a panel is on no string. */
export type LeftWhy =
  /** Its group is too small for any string. */
  | 'too_few'
  /** The strings of its group are full, and no equal cut takes it. */
  | 'left_over'
  /** No input was left for its group. */
  | 'no_input'
  /** No string length of this panel fits the inverter. */
  | 'no_length';

export interface LeftPanel {
  readonly panel: PlacedPanel;
  readonly why: LeftWhy;
}

export interface PlannedString {
  /** Which inverter, from 0, in the order they were asked. */
  readonly box: number;
  readonly input: number;
  /** In the order the current walks them. */
  readonly panels: readonly PlacedPanel[];
}

/** What one inverter got. */
export interface PlannedBox {
  readonly panels: number;
  readonly panelKw: number;
  /** Its panels' kW in percent of its own. */
  readonly percent: number;
  readonly inBand: boolean;
  /** More panel kW than its datasheet allows. */
  readonly over: boolean;
}

export interface WiringPlan {
  readonly strings: readonly PlannedString[];
  readonly left: readonly LeftPanel[];
  readonly boxes: readonly PlannedBox[];
  /** An inverter takes panels of two buildings: its cable goes from one to the other. */
  readonly crosses: boolean;
  /** By how many percent the fullest and the emptiest inverter differ. */
  readonly spread: number;
  readonly short: number;
  /** The longest cable between two panels of a string, and all the cable between rows. */
  readonly longestM: number;
  readonly leadM: number;
}

/** Why no wiring stands: none was asked for, no string length fits, too few panels, or too many boxes. */
export type NoPlan = 'no_box' | 'no_length' | 'too_few' | 'too_many';
export type PlanAnswer =
  | { readonly ok: true; readonly plan: WiringPlan }
  | { readonly ok: false; readonly why: NoPlan };

const PERCENT = 100;
const HAIR = 1e-9;

/** The groups of a roof, and what each box takes of them. */
interface Try {
  readonly groups: readonly PanelGroup[];
  readonly roof: MakerRoof;
  readonly share: Share;
}

const sizesOf = (groups: readonly PanelGroup[], { sorts }: RoofPanels): readonly GroupSize[] => {
  const first = panelKw(sorts[0]);
  return groups.map(({ sort, building, panels }) => ({
    sort,
    building,
    panels: panels.length,
    weight: first > 0 ? panelKw(sorts[sort]) / first : 1,
  }));
};

/** The strings of one box out of its share, on inputs of its own; `from` is the next panel of each group. */
function wiredBox({ groups, roof, share }: Try, u: number, box: MakerBox, from: number[]) {
  const pieces = share[u] ?? [];
  const fit = box.fit(
    pieces.map(({ group, panels }) => ({ sort: groups[group]?.sort ?? 0, panels })),
  );
  const free = box.inputs.map(({ inputs }) => [...inputs]);
  const strings: PlannedString[] = [];
  const left: LeftPanel[] = [];
  let kw = 0;
  for (const [p, { group, panels }] of pieces.entries()) {
    const start = from[group] ?? 0;
    from[group] = start + panels;
    const mine = groups[group]?.panels.slice(start, start + panels) ?? [];
    const cut = fit.pieces[p];
    let next = 0;
    for (const [i, { strings: count, length }] of (cut?.on ?? []).entries()) {
      const input = free[cut?.classes[i] ?? 0]?.shift() ?? 0;
      for (let n = 0; n < count; n++) {
        strings.push({ box: u, input, panels: mine.slice(next, next + length) });
        next += length;
      }
    }
    const { sort = 0, weight = 1 } = roof.groups[group] ?? {};
    kw += next * weight;
    const why = whyLeft(box, sort, panels, cut?.strings ?? 0);
    left.push(...mine.slice(next).map((panel) => ({ panel, why })));
  }
  strings.sort((a, b) => a.input - b.input);
  return { strings, left, load: kw, short: fit.short };
}

function whyLeft({ spans }: MakerBox, sort: number, panels: number, strings: number): LeftWhy {
  const span = spans[sort] ?? null;
  if (span === null) return 'no_length';
  if (panels < span.least) return 'too_few';
  return strings > 0 ? 'left_over' : 'no_input';
}

const buildingsOn = ({ groups }: Try, pieces: readonly Piece[]): number =>
  new Set(pieces.map(({ group }) => groups[group]?.building)).size;

/** A share as strings on inputs; `null` where a box would stand empty. */
function planOf(at: Try, unitKw: number): WiringPlan | null {
  const from = at.groups.map(() => 0);
  const wired = at.roof.boxes.map((box, u) => ({ box, ...wiredBox(at, u, box, from) }));
  if (wired.some(({ strings, box }) => strings.length === 0 && box.holds === 0)) return null;
  const boxes = wired.map(({ box, strings, load }): PlannedBox => {
    const kw = (load + box.holds) * unitKw;
    return {
      panels: strings.reduce((sum, { panels }) => sum + panels.length, 0),
      panelKw: kw,
      percent: Math.round((kw * PERCENT) / (box.spec.acKw ?? 1) + HAIR),
      inBand: load >= box.band.from && load <= box.band.to,
      over: load > box.most,
    };
  });
  const loads = boxes.map(({ panelKw: kw }, u) => kw / (at.roof.boxes[u]?.spec.acKw ?? 1));
  const strings = wired.flatMap((each) => each.strings);
  const steps = strings.map(({ panels }) => stepsOfWalk(panels));
  return {
    strings,
    left: wired.flatMap((each) => each.left),
    boxes,
    crosses: at.share.some((pieces) => buildingsOn(at, pieces) > 1),
    spread: Math.round((Math.max(...loads) - Math.min(...loads)) * PERCENT),
    short: wired.reduce((sum, each) => sum + each.short, 0),
    longestM: Math.max(0, ...steps.map(({ longestM }) => longestM)),
    leadM: steps.reduce((sum, { leadM }) => sum + leadM, 0),
  };
}

/** Inverters within this many percent of each other are as even as can be. */
const EVEN_PERCENT = 15;
const count = <Item>(list: readonly Item[], is: (item: Item) => boolean): number =>
  list.reduce((sum, item) => sum + (is(item) ? 1 : 0), 0);
export const boxesOff = ({ boxes }: WiringPlan): number => count(boxes, ({ inBand }) => !inBand);
const boxesOver = ({ boxes }: WiringPlan): number => count(boxes, ({ over }) => over);

/**
 * Fewest panels left out; then no box above its datasheet, where that can be; then every box inside its
 * band; then none on two buildings; then the most even; then no very short string; then the shortest long lead.
 */
function betterPlan(a: WiringPlan, b: WiringPlan, holds: boolean): number {
  const [offA, offB] = [boxesOff(a), boxesOff(b)];
  const even = ({ spread }: WiringPlan) => Math.floor(spread / EVEN_PERCENT);
  return (
    a.left.length - b.left.length ||
    (holds ? boxesOver(a) - boxesOver(b) : 0) ||
    Math.min(1, offA) - Math.min(1, offB) ||
    Number(a.crosses) - Number(b.crosses) ||
    (offA > 0 ? a.spread - b.spread || offA - offB : even(a) - even(b)) ||
    a.short - b.short ||
    a.longestM - b.longestM
  );
}

/** Panels on a side too short for any string of these boxes: no number of boxes ever takes them. */
export const panelsLost = (panels: RoofPanels, leastOf: (sort: number) => number): number =>
  panels
    .groups(1, true)
    .reduce(
      (sum, group) => sum + (group.panels.length < leastOf(group.sort) ? group.panels.length : 0),
      0,
    );

/** The slow search starts from this many of the best simple shares. */
const MENDED = 3;

/** The simple shares over the groups as they stand, the small ones joined, and all roofs together. */
function triesOf(panels: RoofPanels, boxes: readonly MakerBox[], least: number): readonly Try[] {
  const seen = new Set<string>();
  return [panels.groups(least), panels.groups(1), panels.groups(1, true)].flatMap((groups) => {
    const roof = { groups: sizesOf(groups, panels), boxes };
    return simpleShares(roof).flatMap((share) => {
      const key = JSON.stringify([roof.groups, share]);
      if (seen.has(key)) return [];
      seen.add(key);
      return [{ groups, roof, share }];
    });
  });
}

/**
 * The panels of a roof on these inverters, one entry each. `deep`: where no simple share is right and a
 * better one may be there, the slow search looks for it.
 */
export function wiringPlanOf(
  panels: RoofPanels,
  boxes: readonly MakerBox[],
  deep = true,
): PlanAnswer {
  if (boxes.length === 0) return { ok: false, why: 'no_box' };
  const least = Math.min(...boxes.map((box) => box.least));
  if (!Number.isFinite(least) || boxes.some((box) => box.inputCount === 0 && box.holds === 0)) {
    return { ok: false, why: 'no_length' };
  }
  const unitKw = panelKw(panels.sorts[0]);
  const planned = (tries: readonly Try[]) => tries.flatMap((at) => planOf(at, unitKw) ?? []);
  const tries = triesOf(panels, boxes, least);
  const plans = planned(tries);
  const lost = panelsLost(panels, (sort) =>
    Math.min(...boxes.map(({ spans }) => spans[sort]?.least ?? Number.POSITIVE_INFINITY)),
  );
  const load =
    tries[0]?.roof.groups.reduce((sum, { panels: n, weight }) => sum + n * weight, 0) ?? 0;
  const sum = (of: (box: MakerBox) => number) => boxes.reduce((all, box) => all + of(box), 0);
  const on = load - lost;
  const fitsBand = on >= sum(({ band }) => band.from) && on <= sum(({ band }) => band.to);
  const holds = on <= sum(({ most }) => most);
  const right = (plan: WiringPlan) =>
    plan.left.length <= lost && (fitsBand ? boxesOff(plan) === 0 : !holds || boxesOver(plan) === 0);
  if (deep && boxes.length > 1 && !plans.some(right)) {
    const start = tries
      .map((at) => ({ at, cost: shareCost(at.roof, at.share) }))
      .sort((a, b) => a.cost - b.cost)
      .slice(0, MENDED);
    plans.push(
      ...planned(start.map(({ at }) => ({ ...at, share: mendedShare(at.roof, at.share) }))),
    );
  }
  const [best] = plans.sort((a, b) => betterPlan(a, b, holds));
  if (best !== undefined) return { ok: true, plan: best };
  return { ok: false, why: boxes.length > 1 ? 'too_many' : 'too_few' };
}
