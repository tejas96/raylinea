import type { WiringAir } from './wiring';
import { isCentral } from './wiring-combiners';
import {
  BIT_BIG_PERCENT,
  type BoxFacts,
  inverterInputsOf,
  type WiringRules,
  type WiringSpot,
} from './wiring-lengths';
import { boxesOff, panelsLost, type WiringPlan, wiringPlanOf } from './wiring-maker';
import { BAND_ELSE, BEST_PERCENT, type MakerBox, makerBoxOf, panelKw } from './wiring-maker-box';
import type { RoofPanels } from './wiring-maker-groups';
import type { ModelRefusal, NoPlan } from './wiring-shapes';
import { phasesOrGuess, supplyRefuses } from './wiring-supply';

/**
 * Which inverter the studio offers for a roof, and how many of it. Price never decides: who
 * may not see prices would learn their order.
 */

/** An inverter of the catalog, by the name the caller knows it by. */
export interface OfferedModel {
  readonly key: string;
  readonly spec: BoxFacts;
}

export interface OffersAsk {
  readonly panels: RoofPanels;
  /** In the order the company would pick them: the last used first. Of two as good, the first one wins. */
  readonly models: readonly OfferedModel[];
  /** What the site's meter has; `null` while it is not known. */
  readonly phases: 1 | 3 | null;
  /** No meter: the inverter makes the house's own supply, so any phases and volts may stand. */
  readonly offGrid: boolean;
  readonly air: Pick<WiringAir, 'coldC' | 'hotC'>;
  readonly rules: WiringRules;
  readonly spots?: readonly WiringSpot[];
}

/** One model, so many of it, and what each gets. */
export interface WiringOffer {
  readonly key: string;
  readonly count: number;
  readonly plan: WiringPlan;
  /** Every inverter is inside its band. */
  readonly inBand: boolean;
  /** Where one of them stops, the others still give near their part. */
  readonly standsAlone: boolean;
}

export type ModelChoice =
  | { readonly key: string; readonly offer: WiringOffer }
  | { readonly key: string; readonly why: ModelRefusal };

const PERCENT = 100;
/** Of several inverters each holds nearly its even part from this share of it. */
const EVEN_SHARE = 0.8;
/** A second offer, with more inverters, only from this many kW of panels. */
const SPARE_FROM_KW = 10;
/** From this many panels a site is big: only the models nearest in kW are tried for the offer. */
const BIG_SITE = 1000;
const TRIED_ON_BIG = 3;

const kwOfPanels = ({ sorts, groups }: RoofPanels): number =>
  groups(1).reduce((sum, { sort, panels }) => sum + panels.length * panelKw(sorts[sort]), 0);

/** A model weighed against the roof, and how many of it are worth a try, the likeliest first. */
interface Weighed {
  readonly model: OfferedModel;
  readonly box: MakerBox;
  readonly likely: number;
}

/** A model as the maker takes it on this roof, or why no string of the roof works on it. */
export function boxHere(
  spec: OfferedModel['spec'],
  { panels, air, rules, spots }: Pick<OffersAsk, 'panels' | 'air' | 'rules' | 'spots'>,
): MakerBox | ModelRefusal {
  const box = makerBoxOf(spec, { sorts: panels.sorts, air, rules, spots });
  if (box === null || spec.mppt == null || spec.maxDcV == null) return 'no_sheet';
  if (!Number.isFinite(box.least)) return 'no_length';
  if (box.inputCount > 0) return box;
  const guessed = inverterInputsOf(spec, rules).some((input) => input.guessed);
  return guessed ? 'short_guess' : 'short_over';
}

function weighedModel(model: OfferedModel, ask: OffersAsk): Weighed | ModelRefusal {
  const { panels } = ask;
  const box = boxHere(model.spec, ask);
  if (typeof box === 'string') return box;
  const lost = panelsLost(panels, (sort) => box.spans[sort]?.least ?? Number.POSITIVE_INFINITY);
  const share = panels.count === 0 ? 0 : (panels.count - lost) / panels.count;
  const kw = kwOfPanels(panels) * share;
  const each = ((model.spec.acKw ?? 1) * BEST_PERCENT) / PERCENT;
  return { model, box, likely: Math.max(1, Math.round(kw / each)) };
}

const offered = ({ model }: Weighed, count: number, plan: WiringPlan): WiringOffer => {
  const panels = plan.strings.reduce((sum, string) => sum + string.panels.length, 0);
  const fewest = Math.min(...plan.boxes.map((box) => box.panels));
  return {
    key: model.key,
    count,
    plan,
    inBand: boxesOff(plan) === 0,
    standsAlone: count > 1 && fewest >= ((panels + plan.left.length) / count) * EVEN_SHARE,
  };
};

/** The plans of one model with one fewer, as many, and one more than is likely. */
function offersOfModel(weighed: Weighed, panels: RoofPanels): readonly WiringOffer[] | NoPlan {
  const { likely, box } = weighed;
  const offers: WiringOffer[] = [];
  // Why the fewest of them cannot be: one alone that starts no string says more than two that do not.
  let why: NoPlan | null = null;
  for (const count of new Set([Math.max(1, likely - 1), likely, likely + 1])) {
    // The slow search only where the panels may fit in so many.
    const load = box.band.to * count;
    const answer = wiringPlanOf(
      panels,
      Array(count).fill(box),
      panels.count <= load || count === likely,
    );
    if (answer.ok) offers.push(offered(weighed, count, answer.plan));
    else why ??= answer.why;
  }
  return offers.length > 0 ? offers : (why ?? 'too_few');
}

const percentOf = ({ plan }: WiringOffer): number =>
  plan.boxes.reduce((sum, { percent }) => sum + percent, 0) / Math.max(1, plan.boxes.length);

/** It may be offered though not every one is inside its band: it leaves no panel out and is a bit big. */
function bitBig({ plan }: WiringOffer, { bandPercent }: WiringRules): boolean {
  const { to } = bandPercent ?? BAND_ELSE;
  const right = ({ percent, over }: WiringPlan['boxes'][number]) =>
    !over && percent >= BIT_BIG_PERCENT && percent <= to;
  return plan.left.length === 0 && plan.boxes.every(right);
}

/** Fewest panels left out; none on two buildings; fewest inverters; no very short string; nearest its best. */
const inOrder = (a: WiringOffer, b: WiringOffer): number =>
  a.plan.left.length - b.plan.left.length ||
  Number(a.plan.crosses) - Number(b.plan.crosses) ||
  a.count - b.count ||
  a.plan.short - b.plan.short ||
  Math.abs(percentOf(a) - BEST_PERCENT) - Math.abs(percentOf(b) - BEST_PERCENT);

/** Of those a bit too big the fullest one, then the fewest. */
const inOrderBig = (a: WiringOffer, b: WiringOffer): number =>
  percentOf(b) - percentOf(a) || a.count - b.count;

/** Models by how they stand to the supply: those that may join it, and why the others may not. */
function modelsHere(ask: OffersAsk) {
  const { panels, models, rules, offGrid } = ask;
  const { supply } = rules.facts;
  const kw = kwOfPanels(panels);
  const phases = phasesOrGuess(ask.phases, kw, supply);
  const weighed: Weighed[] = [];
  const refused = new Map<string, ModelRefusal>();
  for (const model of models) {
    const refusal = offGrid ? null : supplyRefuses(model.spec, { phases, kw }, supply);
    const found = refusal ?? weighedModel(model, ask);
    if (typeof found === 'string') refused.set(model.key, found);
    else weighed.push(found);
  }
  return { phases, kw, weighed, refused };
}

/** How many panels an inverter needs, and whether a string asks for them, so that they face one way. */
export interface FewestPanels {
  readonly count: number;
  readonly oneWay: boolean;
}

/**
 * The fewest panels with which an inverter of the catalog may be offered: a string starts, and it is a bit
 * big at most. `null`: no inverter may join here at all.
 */
export function fewestPanelsOf(ask: OffersAsk): FewestPanels | null {
  const each = Math.max(...ask.panels.sorts.map(panelKw));
  const needs = modelsHere(ask).weighed.map(({ model, box }) => {
    const fills = ((model.spec.acKw ?? 0) * (BIT_BIG_PERCENT - ROUNDS)) / PERCENT / each;
    const count = Math.max(box.least, Math.ceil(fills));
    return { count, oneWay: count === box.least };
  });
  const [least] = needs.sort((a, b) => a.count - b.count || Number(a.oneWay) - Number(b.oneWay));
  return least ?? null;
}
/** A percent is rounded before it is weighed: this much less is as good. */
const ROUNDS = 0.5;

/** A central inverter is offered by itself only from this many kW of panels: a smaller roof has the wall for others. */
const CENTRAL_FROM_KW = 500;

/** The models that are tried for the offer: on a big site only those nearest in kW. */
function triedFor({ panels }: OffersAsk, all: readonly Weighed[], kw: number) {
  const weighed = all.filter(({ model }) => kw >= CENTRAL_FROM_KW || !isCentral(model.spec));
  const byCount = [...weighed].sort((a, b) => a.likely - b.likely);
  if (panels.count < BIG_SITE) return byCount;
  const need = (kw * PERCENT) / BEST_PERCENT;
  const off = ({ model }: Weighed) => Math.abs((model.spec.acKw ?? 0) - need);
  const nearest = new Set([...weighed].sort((a, b) => off(a) - off(b)).slice(0, TRIED_ON_BIG));
  return byCount.filter((each) => nearest.has(each));
}

/** What the studio offers, and one with more inverters where one that stops leaves the others at work. */
export interface WiringOffers {
  readonly best: WiringOffer | null;
  readonly spare: WiringOffer | null;
  /** The phases it was worked out for: a guess while the meter is not known. */
  readonly phases: 1 | 3;
  readonly kw: number;
}

/**
 * Whether more inverters are offered beside the best: on a site big enough, with a meter. Without one the
 * battery stands on the first inverter alone, so the house is dark once that one stops.
 */
const wantsSpare = (kw: number, { offGrid }: OffersAsk): boolean => kw >= SPARE_FROM_KW && !offGrid;

/** The first of some offers, and the first with more inverters that holds its own when one stops. */
function pickedOf(
  offers: readonly WiringOffer[],
  kw: number,
  ask: OffersAsk,
): Pick<WiringOffers, 'best' | 'spare'> {
  const [best = null] = offers;
  const spare =
    best === null || !wantsSpare(kw, ask)
      ? undefined
      : offers.find((offer) => offer.count > best.count && offer.standsAlone);
  return { best, spare: spare ?? null };
}

/** The offers of some models, those inside their band apart from those a bit too big, each in its order. */
function offersFrom(models: readonly Weighed[], ask: OffersAsk, kw: number) {
  const right: WiringOffer[] = [];
  const big: WiringOffer[] = [];
  for (const weighed of models) {
    const { best, spare } = pickedOf([...right].sort(inOrder), kw, ask);
    // Every model from here on needs more inverters than both: none comes before them.
    const enough = wantsSpare(kw, ask) ? spare : best;
    if (best?.plan.left.length === 0 && enough !== null && weighed.likely - 1 > enough.count) break;
    const offers = offersOfModel(weighed, ask.panels);
    if (typeof offers === 'string') continue;
    right.push(...offers.filter(({ inBand }) => inBand));
    big.push(...offers.filter((offer) => !offer.inBand && bitBig(offer, ask.rules)));
  }
  return { right: right.sort(inOrder), big };
}

/**
 * What the studio offers for a roof; no `best` where nothing in the catalog suits it. On a 3-phase meter
 * a 3-phase inverter that fits always comes first.
 */
export function wiringOffersOf(ask: OffersAsk): WiringOffers {
  const { phases, kw, weighed } = modelsHere(ask);
  const of = (same: boolean) => {
    const models = weighed.filter(({ model }) => (model.spec.phases === phases) === same);
    return offersFrom(triedFor(ask, models, kw), ask, kw);
  };
  const same = of(true);
  if (same.right.length > 0) return { ...pickedOf(same.right, kw, ask), phases, kw };
  const others = of(false);
  const offers =
    others.right.length > 0 ? others.right : [...same.big, ...others.big].sort(inOrderBig);
  return { ...pickedOf(offers, kw, ask), phases, kw };
}

/** The number of one model that suits the roof best: inside its band, else what its datasheet allows. */
const forList = (a: WiringOffer, b: WiringOffer): number => {
  const over = ({ plan }: WiringOffer) => plan.boxes.filter((box) => box.over).length;
  return (
    a.plan.left.length - b.plan.left.length ||
    over(a) - over(b) ||
    Number(b.inBand) - Number(a.inBand) ||
    (a.inBand ? inOrder(a, b) : inOrderBig(a, b))
  );
};

/**
 * Every model of the catalog, each with the number of it that suits this roof best, or why it is not for
 * it: those inside their band first, then the others that can stand, then the ones that cannot.
 */
export function wiringChoicesOf(ask: OffersAsk): readonly ModelChoice[] {
  const { weighed, refused } = modelsHere(ask);
  const offers: WiringOffer[] = [];
  for (const each of weighed) {
    const found = offersOfModel(each, ask.panels);
    if (typeof found === 'string') refused.set(each.model.key, found);
    else offers.push(...[...found].sort(forList).slice(0, 1));
  }
  offers.sort((a, b) => Number(b.inBand) - Number(a.inBand) || inOrder(a, b));
  return [
    ...offers.map((offer) => ({ key: offer.key, offer })),
    ...ask.models.flatMap(({ key }) => {
      const why = refused.get(key);
      return why === undefined ? [] : [{ key, why }];
    }),
  ];
}
