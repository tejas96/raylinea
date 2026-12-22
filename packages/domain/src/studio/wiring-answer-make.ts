import type { StudioDocument } from './document';
import type { InverterModel } from './wiring';
import type { WiringGround } from './wiring-ground';
import {
  type AskedBox,
  type LayAsk,
  panelsToLay,
  siteKw,
  wiringLaidOf,
  wiringShared,
} from './wiring-lay';
import { boxesOff, type WiringPlan, wiringPlanOf } from './wiring-maker';
import { BEST_PERCENT, type MakerBox, makerBoxOf } from './wiring-maker-box';
import type { RoofPanels } from './wiring-maker-groups';
import {
  type OfferedModel,
  type OffersAsk,
  type WiringOffer,
  wiringChoicesOf,
  wiringOffersOf,
} from './wiring-offers';
import { wiringSiteOf } from './wiring-site';
import { phasesOrGuess, supplyRefuses } from './wiring-supply';
import type {
  CatalogInverter,
  ModelLine,
  WiringAskOf,
  WiringCounted,
  WiringOffered,
  WiringOn,
} from './wiring-wants';

/**
 * The answers that lay a wiring (`T-M05-006`): the offer of a catalog, the roof shared over a number of
 * inverters, and what each model of the catalog would carry.
 */

/** The design with the rows and the wiring of an ask on it. */
export const documentOf = (
  ground: WiringGround,
  { rows, kinds, wiring }: WiringOn,
): StudioDocument => {
  const { wiring: _before, ...document } = ground.withRows(rows, kinds);
  return wiring === null ? document : { ...document, wiring };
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
    inBand: boxesOff(plan) === 0,
    over: plan.boxes.some(({ over }) => over),
  };
}

/** The offers of a catalog, each as a whole wiring that stands where the studio would put it. */
export function offersOf(ground: WiringGround, ask: WiringAskOf<'offers'>): WiringOffered {
  const { models, air, rules, dark } = ask;
  const document = documentOf(ground, ask);
  const site = wiringSiteOf(document);
  const panels = panelsToLay({ document, dark }, site);
  const offers: OffersAsk = {
    ...{ panels, air, rules, phases: ask.phases },
    models: models.flatMap(offeredOf),
  };
  const { best, spare, phases } = wiringOffersOf(offers);
  const laidOf = (offer: WiringOffer | null) => {
    const model = models.find(({ key }) => key === offer?.key);
    if (offer === null || model === undefined) return null;
    const { key, ...facts } = model;
    const { count, inBand, standsAlone, plan } = offer;
    const boxes = Array.from({ length: count }, (): AskedBox => ({ model: 0, setBy: 'system' }));
    const answer = wiringLaidOf(
      ground,
      { document, models: [facts], boxes, stays: [], air, phases: ask.phases, dark, rules },
      site,
      plan,
    );
    // A plan of the maker fails only for want of a place, or past what a design holds.
    return answer.ok
      ? { ...answer.laid, key, count, inBand, standsAlone }
      : { failed: answer.why === 'full' ? ('full' as const) : ('no_place' as const) };
  };
  const [first, second] = [laidOf(best), laidOf(spare)];
  if (first !== null && !('failed' in first)) {
    const other = second === null || 'failed' in second ? null : second;
    return { best: first, spare: other, phases, none: null };
  }
  const failed = first?.failed ?? null;
  const none = failed === null ? whyNone(offers) : { why: failed, least: null, near: [] };
  return { best: null, spare: null, phases, none };
}

/** An inverter with less than this share of its kW is far too big: small ones come first there. */
const FAR_TOO_BIG_PERCENT = 60;
/** The card names this many of the nearest. */
const NEAR = 2;

/** Why nothing suits a roof, with the inverters that come nearest. */
function whyNone(offers: OffersAsk): NonNullable<WiringOffered['none']> {
  const { models, panels, air, rules } = offers;
  if (models.length === 0) return { why: 'no_model', least: null, near: [] };
  const choices = wiringChoicesOf(offers);
  const leasts = models.flatMap(({ spec }) => {
    const least = makerBoxOf(spec, { sorts: panels.sorts, air, rules })?.least;
    return least === undefined || !Number.isFinite(least) ? [] : [least];
  });
  const least = leasts.length === 0 ? null : Math.min(...leasts);
  const stand = choices.flatMap((choice) => ('offer' in choice ? [choice.offer] : []));
  const bigOnly = stand.every(({ plan }) =>
    plan.boxes.every(({ percent }) => percent < FAR_TOO_BIG_PERCENT),
  );
  const starts = choices.some((choice) => 'why' in choice && choice.why === 'too_few');
  const few = stand.length > 0 ? bigOnly : starts;
  return {
    why: few ? 'too_few' : 'none_fits',
    least,
    near: stand.slice(0, NEAR).map(({ key, count, plan }) => lineOf(key, count, plan)),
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
  const { boxes, models, stays, sizes, keep, air, phases, dark, rules } = ask;
  const document = documentOf(ground, ask);
  const lay: LayAsk = { document, models, boxes, stays, air, phases, dark, rules };
  const panels = panelsToLay({ document, dark }, wiringSiteOf(document));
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
    return supplyRefuses(spec, site, rules.facts.supply) === null ? [{ size, box }] : [];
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
    models: [facts],
    boxes: boxes.map((box) => ({ ...box, model: 0 })),
  });
  return swapped.ok ? { ...same, answer: swapped, swapped: { from: now.item, to: key } } : same;
}

/** Every model of the catalog with what it would carry: all inverters of the roof, or one among the others. */
export function choicesOf(ground: WiringGround, ask: WiringAskOf<'choices'>): readonly ModelLine[] {
  const { models, one, air, rules, dark, phases, wiring } = ask;
  const document = documentOf(ground, ask);
  const panels = panelsToLay({ document, dark }, wiringSiteOf(document));
  if (one === null || wiring === null) {
    const offers = { panels, air, rules, phases, models: models.flatMap(offeredOf) };
    return wiringChoicesOf(offers).map((choice) =>
      'offer' in choice
        ? lineOf(choice.key, choice.offer.count, choice.offer.plan)
        : { key: choice.key, why: choice.why },
    );
  }
  const makerOf = (spec: InverterModel['spec'] | undefined) =>
    spec?.kind === 'inverter' ? makerBoxOf(spec, { sorts: panels.sorts, air, rules }) : null;
  const standing = wiring.boxes.map(({ model }) =>
    makerOf(wiring.models.find(({ id }) => id === model)?.spec),
  );
  const kw = siteKw(document);
  const site = { kw, phases: phasesOrGuess(phases, kw, rules.facts.supply) };
  return models.map(({ key, spec }): ModelLine => {
    if (spec.kind !== 'inverter') return { key, why: 'no_sheet' };
    const why = supplyRefuses(spec, site, rules.facts.supply);
    if (why !== null) return { key, why };
    const boxes = standing.map((box, at) => (at === one ? makerOf(spec) : box));
    if (boxes.some((box) => box === null)) return { key, why: 'no_sheet' };
    const answer = wiringPlanOf(
      panels,
      boxes.flatMap((box) => box ?? []),
    );
    return answer.ok ? lineOf(key, 1, answer.plan, one) : { key, why: answer.why };
  });
}
