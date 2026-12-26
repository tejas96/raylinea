import type { StudioDocument } from './document';
import type { InverterModel } from './wiring';
import { withoutTheirs } from './wiring-battery';
import { keepsBatteries } from './wiring-battery-choices';
import { placeGone } from './wiring-box-place';
import type { WiringGround } from './wiring-ground';
import { besideOf, type LayAsk, panelsToLay, wiringLaidOf, wiringShared } from './wiring-lay';
import type { AskedBox } from './wiring-lay-places';
import { BIT_BIG_PERCENT } from './wiring-lengths';
import { isSmall } from './wiring-lines';
import { boxesOff, type WiringPlan, wiringPlanOf } from './wiring-maker';
import { BEST_PERCENT, type MakerBox, makerBoxOf } from './wiring-maker-box';
import type { RoofPanels } from './wiring-maker-groups';
import { smallOfferOf, smallPlanOf } from './wiring-maker-lines';
import {
  boxHere,
  fewestPanelsOf,
  type OfferedModel,
  type OffersAsk,
  type WiringOffer,
  wiringChoicesOf,
  wiringOffersOf,
} from './wiring-offers';
import { ON_ONE_PHASE } from './wiring-one-phase';
import { onMeter } from './wiring-phases';
import type { CatalogInverter, ModelLine } from './wiring-shapes';
import { siteKw, wiringSiteOf } from './wiring-site';
import { phasesOrGuess, supplyRefuses } from './wiring-supply';
import type { WiringAskOf, WiringCounted, WiringOffered, WiringOn } from './wiring-wants';

/**
 * The answers that lay a wiring: the offer of a catalog, the roof shared over a number of
 * inverters, and what each model of the catalog would carry.
 */

/** The design with the rows and the wiring of an ask on it, as the site's meter makes it, else the likely one. */
export const documentOf = (
  ground: WiringGround,
  { rows, kinds, wiring, phases, rules }: WiringOn,
): StudioDocument => {
  const { wiring: _before, ...document } = ground.withRows(rows, kinds);
  if (wiring === null) return document;
  const likely = phasesOrGuess(phases, siteKw(document), rules.facts.supply);
  return { ...document, wiring: onMeter(wiring, likely) };
};

const offeredOf = ({ key, spec }: CatalogInverter): OfferedModel[] =>
  spec.kind === 'inverter' ? [{ key, spec }] : [];

function lineOf(key: string, count: number, plan: WiringPlan, mine?: number): ModelLine {
  const panels = plan.boxes.map((box) => box.panels);
  const spanOf = (of: readonly number[]) => [Math.min(...of), Math.max(...of)] as const;
  const rest = mine === undefined ? [] : panels.filter((_, at) => at !== mine);
  return {
    ...{ key, count, left: plan.left.length },
    panels: spanOf(mine === undefined ? panels : [panels[mine] ?? 0]),
    others: rest.length === 0 ? null : spanOf(rest),
    load: loadOf(plan.boxes),
  };
}

function loadOf(boxes: WiringPlan['boxes']): Extract<ModelLine, { count: number }>['load'] {
  if (boxes.some(({ over }) => over)) return 'over';
  const off = boxes.filter(({ inBand }) => !inBand);
  if (off.length === 0) return 'right';
  return off.some(({ percent }) => percent > BEST_PERCENT) ? 'full' : 'big';
}

/** The offers of a catalog, each as a whole wiring that stands where the studio would put it. */
export function offersOf(ground: WiringGround, ask: WiringAskOf<'offers'>): WiringOffered {
  const { models, air, rules, dark, offGrid } = ask;
  const document = withoutTheirs(documentOf(ground, ask), offGrid);
  const site = wiringSiteOf(document);
  const panels = panelsToLay({ document, dark }, site);
  const offers: OffersAsk = {
    ...{ panels, air, rules, phases: ask.phases, offGrid },
    models: models.flatMap(offeredOf),
  };
  const { best, spare, phases } = wiringOffersOf(offers);
  if (!offGrid && ask.phases === 1 && best !== null && best.count > ON_ONE_PHASE) {
    const none = { why: 'one_phase', least: 0, oneWay: false, near: [], small: null } as const;
    return { best: null, spare: null, phases, none };
  }
  // Where a person put an inverter, the new one stands too, while that place is there and has the room.
  const put = (document.wiring?.boxes ?? []).filter(
    ({ place }) => place.setBy === 'person' && !placeGone(ground.surfaces, place),
  );
  const laidOf = (offer: WiringOffer | null) => {
    const model = models.find(({ key }) => key === offer?.key);
    if (offer === null || model === undefined) return null;
    const { key, ...facts } = model;
    const { count, inBand, standsAlone, plan } = offer;
    const boxes = Array.from({ length: count }, (_, i): AskedBox => {
      const was = put[i]?.id;
      return { model: 0, setBy: 'system', ...(was === undefined ? {} : { was }) };
    });
    const answer = wiringLaidOf(
      ground,
      {
        ...{ document, models: [facts], boxes, stays: [], air, phases: ask.phases, offGrid },
        ...{ dark, rules },
      },
      site,
      plan,
    );
    // A plan of the maker fails only for want of a place, or past what a design holds.
    return answer.ok
      ? { ...answer.laid, ...{ key, count, inBand, standsAlone } }
      : { failed: answer.why === 'full' ? ('full' as const) : ('no_place' as const) };
  };
  const [first, second] = [laidOf(best), laidOf(spare)];
  if (first !== null && !('failed' in first)) {
    const other = second === null || 'failed' in second ? null : second;
    return { best: first, spare: other, phases, none: null };
  }
  const failed = first?.failed ?? null;
  const none =
    failed === null ? whyNone(offers) : { why: failed, least: 0, oneWay: false, near: [] };
  const lines = { document, air, phases: ask.phases, offGrid, dark, rules, freeOnly: false };
  const small = offGrid ? null : smallOfferOf(ground, lines, models);
  return { best: null, spare: null, phases, none: { ...none, small } };
}

/** The card names this many of the nearest. */
const NEAR = 2;

/** The inverters that cannot do it at all, one for each reason: the first of the list's order. */
function refusedOf(choices: ReturnType<typeof wiringChoicesOf>): readonly ModelLine[] {
  const said = new Map<string, ModelLine>();
  for (const choice of choices) {
    if ('why' in choice && !said.has(choice.why)) said.set(choice.why, choice);
  }
  return [...said.values()];
}

/** More panels are the way out up to this many times those that stand; past it, a smaller inverter is. */
const MORE_TIMES = 2;

/** Why nothing suits a roof, with the inverters that come nearest. */
function whyNone(offers: OffersAsk): Omit<NonNullable<WiringOffered['none']>, 'small'> {
  const { models, panels } = offers;
  if (models.length === 0) return { why: 'no_model', least: 0, oneWay: false, near: [] };
  const choices = wiringChoicesOf(offers);
  const least = fewestPanelsOf(offers);
  const stand = choices.flatMap((choice) => ('offer' in choice ? [choice.offer] : []));
  const bigOnly = stand.every(({ plan }) =>
    plan.boxes.every(({ percent }) => percent < BIT_BIG_PERCENT),
  );
  const starts = choices.some((choice) => 'why' in choice && choice.why === 'too_few');
  const few =
    least !== null &&
    (stand.length > 0 ? bigOnly && least.count <= panels.count * MORE_TIMES : starts);
  const near = stand.slice(0, NEAR).map(({ key, count, plan }) => lineOf(key, count, plan));
  return {
    why: few ? 'too_few' : 'none_fits',
    least: few ? least.count : 0,
    oneWay: few && least.oneWay,
    near: near.length > 0 ? near : refusedOf(choices).slice(0, NEAR),
  };
}

/** The most inverters a roof can feed, and the fewest panels one of them needs: whole strings on each side. */
function mostOf(panels: RoofPanels, boxes: readonly MakerBox[]) {
  const sides = panels.groups(1);
  const fed = boxes.map((box) => ({
    least: box.least,
    most: sides.reduce((sum, { sort, panels: on }) => {
      const least = box.spans[sort]?.least;
      return sum + (least === undefined ? 0 : Math.floor(on.length / least));
    }, 0),
  }));
  const [first] = fed.sort((a, b) => b.most - a.most || a.least - b.least);
  return first ?? { least: 0, most: 0 };
}

/** The order in which sizes suit a number of inverters: fewest left out, inside the band, nearest its best. */
const suits = (a: WiringPlan, b: WiringPlan): number =>
  a.left.length - b.left.length ||
  Math.min(1, boxesOff(a)) - Math.min(1, boxesOff(b)) ||
  farFromBest(a) - farFromBest(b);
const farFromBest = ({ boxes }: WiringPlan): number =>
  Math.max(...boxes.map(({ percent }) => Math.abs(percent - BEST_PERCENT)));

/** The roof shared over so many inverters, with the size of the brand that fits the number. */
export function countOf(ground: WiringGround, ask: WiringAskOf<'count'>): WiringCounted {
  const { boxes, models, stays, sizes, keep, air, phases, dark, rules, offGrid } = ask;
  const document = documentOf(ground, ask);
  const lay: LayAsk = { document, models, boxes, stays, air, phases, dark, rules, offGrid };
  const panels = panelsToLay({ document, dark }, wiringSiteOf(document), besideOf(document));
  const makerOf = (spec: InverterModel['spec']) =>
    spec.kind === 'inverter' ? makerBoxOf(spec, { sorts: panels.sorts, air, rules }) : null;
  const used = [...new Set(boxes.map(({ model }) => model))];
  const [one] = used;
  const now = models[one ?? -1];
  const inUse = used.flatMap((at) => makerOf(models[at]?.spec ?? { kind: 'micro_inverter' }) ?? []);
  const kw = siteKw(document);
  const site = { kw, phases: phasesOrGuess(phases, kw, rules.facts.supply) };
  const others = sizes.flatMap((size) => {
    const box = makerOf(size.spec);
    const { spec } = size;
    if (box === null || spec.kind !== 'inverter' || size.item === now?.item) return [];
    const joins = offGrid || supplyRefuses(spec, site, rules.facts.supply) === null;
    const keeps = ask.wiring === null || keepsBatteries(ask.wiring, size, site.phases);
    return joins && keeps ? [{ size, box }] : [];
  });
  const free = !keep && used.length === 1 && stays.length === 0;
  const own = !free || boxes.some(({ setBy }) => setBy === 'person');
  const fed = mostOf(panels, [...inUse, ...(own ? [] : others.map(({ box }) => box))]);
  const answer = wiringShared(ground, lay);
  const planOf = (box: MakerBox | undefined) => {
    const found = box && wiringPlanOf(panels, Array(boxes.length).fill(box));
    return found?.ok ? found.plan : null;
  };
  const same = { answer, ...fed, swapped: null, better: null };
  const right = answer.ok && answer.laid.plan.boxes.every(({ inBand }) => inBand);
  if (used.length !== 1 || right || now === undefined) return same;
  const mine = planOf(inUse[0]);
  const [fit] = others
    .flatMap(({ size, box }) => {
      const plan = planOf(box);
      return plan === null || (mine !== null && suits(plan, mine) >= 0) ? [] : [{ size, plan }];
    })
    .sort((a, b) => suits(a.plan, b.plan));
  if (fit === undefined) return same;
  const { key, ...facts } = fit.size;
  if (own) return { ...same, better: key };
  const swapped = wiringShared(ground, {
    ...lay,
    models: [facts, ...models.filter(({ spec }) => isSmall(spec))],
    boxes: boxes.map((box) => ({ ...box, model: 0 })),
  });
  return swapped.ok ? { ...same, answer: swapped, swapped: { from: now.item, to: key } } : same;
}

/** Every model of the catalog with what it would carry: all inverters of the roof, or one among the others. */
export function choicesOf(ground: WiringGround, ask: WiringAskOf<'choices'>): readonly ModelLine[] {
  const { models, one, air, rules, dark, phases, wiring, offGrid } = ask;
  const document = documentOf(ground, ask);
  const all = wiringSiteOf(document);
  const panels = panelsToLay({ document, dark }, all, besideOf(document));
  const kw = siteKw(document);
  const site = { kw, phases: phasesOrGuess(phases, kw, rules.facts.supply) };
  if (one === null || wiring === null) {
    const offers = { panels, air, rules, phases, offGrid, models: models.flatMap(offeredOf) };
    const strings = wiringChoicesOf(offers).map((choice) =>
      'offer' in choice
        ? lineOf(choice.key, choice.offer.count, choice.offer.plan)
        : { key: choice.key, why: choice.why },
    );
    // Small ones go under every panel of the roof, those of the lines that stand too.
    const every = panelsToLay({ document, dark }, all);
    const small = models.flatMap((model) =>
      smallLine(model, every, { ...ask, phases: site.phases }),
    );
    return [...strings, ...small].sort((a, b) => suitsAs(a) - suitsAs(b));
  }
  const madeOf = (spec: InverterModel['spec']) =>
    spec.kind === 'inverter' ? boxHere(spec, { panels, air, rules }) : 'no_sheet';
  // Those of one model are one to the maker: what it learns of one goes for all.
  const ofModel = new Map(wiring.models.map(({ id, spec }) => [id, madeOf(spec)]));
  const standing = wiring.boxes.map(({ model }) => ofModel.get(model) ?? 'no_sheet');
  // Small ones stand under panels: none of them takes the place of an inverter among others.
  const others = models.filter(({ spec }) => !isSmall(spec));
  const lines = others.map(({ key, spec }): ModelLine => {
    if (spec.kind !== 'inverter') return { key, why: 'no_sheet' };
    const why = offGrid ? null : supplyRefuses(spec, site, rules.facts.supply);
    if (why !== null) return { key, why };
    const mine = madeOf(spec);
    if (typeof mine === 'string') return { key, why: mine };
    const boxes = standing.flatMap((box, at) => {
      if (at === one) return mine;
      return typeof box === 'string' ? [] : box;
    });
    if (boxes.length < standing.length) return { key, why: 'others_unfit' };
    const answer = wiringPlanOf(panels, boxes);
    return answer.ok ? lineOf(key, 1, answer.plan, one) : { key, why: answer.why };
  });
  return lines.sort((a, b) => suitsAs(a) - suitsAs(b));
}

/** What a small inverter would make here: so many of it, on so many lines. */
function smallLine(
  { key, spec }: CatalogInverter,
  panels: RoofPanels,
  ask: Pick<WiringAskOf<'choices'>, 'air' | 'rules' | 'offGrid'> & { readonly phases: 1 | 3 },
): readonly ModelLine[] {
  if (!isSmall(spec)) return [];
  if (ask.offGrid) return [{ key, why: 'needs_grid' }];
  const plan = smallPlanOf(panels, spec, ask);
  if (plan === null) return [{ key, why: 'no_length' }];
  const { lines, left, units } = plan;
  const longest = Math.max(...lines.map((line) => line.length));
  return [{ ...{ key, units, longest }, lines: lines.length, left: left.length }];
}

const LOADS = ['right', 'big', 'full', 'over'] as const;
/** The place of a model in the list: those that suit first, then those that leave panels out, then the rest. */
function suitsAs(line: ModelLine): number {
  if ('why' in line) return LOADS.length * 2;
  return ('load' in line ? LOADS.indexOf(line.load) : 0) + (line.left > 0 ? LOADS.length : 0);
}
