import {
  type BoxId,
  endsOnBox,
  isSmall,
  type MeasurementSystem,
  type ModelLine,
  optimisedPanels,
  type StudioWiring,
  samePart,
  type WiringFoot,
  wiringChecksOf,
} from '@raylinea/domain';
import type { WiringCounted } from '@raylinea/domain/studio-kernel';
import type { SupplySaving } from './use-supply-save';
import type { WiringBatteryRead } from './use-wiring-battery';
import type { WiringFacts } from './use-wiring-facts';
import type { JoinedRead } from './use-wiring-joined';
import type { useWiringMove } from './use-wiring-move';
import type { WiringPartRead } from './use-wiring-optimisers';
import type { WiringShare } from './use-wiring-share';
import type { WiringWorks } from './use-wiring-works';
import {
  biggerOf,
  freeViewOf,
  loadViewOf,
  partsOffered,
  phasesViewOf,
  removeViewOf,
  shadeViewOf,
  smallOf,
} from './wiring-ask-views';
import { chipsOf, handTaken } from './wiring-bar-view';
import { batteriesViewOf, batteryCardOf, hybridViewOf } from './wiring-battery-view';
import { boardNear, boardViewOf } from './wiring-boards-view';
import { boxCardOf, boxesViewOf, placeViewOf } from './wiring-box-view';
import { cableCardOf } from './wiring-cable-view';
import { faultsShown } from './wiring-fault-shown';
import { footOpens } from './wiring-foot-of';
import { moveViewOf } from './wiring-move-view';
import { numberViewOf } from './wiring-number-view';
import { type ModelsInUse, modelRowsOf } from './wiring-offer-view';
import { footOfCheck, footOfFault, footOfOffered } from './wiring-open-acts';
import type { CheckRow, WiringFootShown } from './wiring-screen-view';
import { batteriesTaken } from './wiring-share-ask';
import { stringCardOf, stringRowsOf } from './wiring-string-view';

/** Where the sliders of the air start when no station says it: a person then moves them. */
export const AIR_START = { coldC: 0, hotC: 45 };

/** What the parts at the foot are made from. */
export interface PartsFrom {
  readonly works: WiringWorks;
  readonly facts: WiringFacts;
  readonly share: WiringShare;
  readonly move: ReturnType<typeof useWiringMove>;
  /** The meter or the bill is being saved with the site. */
  readonly supply: SupplySaving;
  /** What the catalog's inverters are on this roof, while a part that needs them stands. */
  readonly choices: readonly ModelLine[] | null;
  readonly choicesFailed: boolean;
  /** The roof shared anew, as the part at the foot asks it. */
  readonly shared: {
    readonly counted: WiringCounted | null;
    readonly working: boolean;
    readonly failed: boolean;
  };
  /** The string that could take the panels on none, while their card stands. */
  readonly joined: JoinedRead | null;
  readonly units: MeasurementSystem;
  readonly editable: boolean;
  /** The wiring that stands is on the screen, and not an offer. */
  readonly stands: boolean;
  /** The wiring as the string's card or *Move* opened: once another one stands, what went shows. */
  readonly before: StudioWiring | null;
  /** A finger holds something of the wiring: what stands on the screen is not saved yet. */
  readonly dragged: boolean;
  readonly battery: WiringBatteryRead;
  readonly part: WiringPartRead;
  /** What the part on top was opened from; `null`: from the house or the bar. */
  readonly under: WiringFoot['kind'] | null;
}

type PartOf = {
  readonly [Kind in WiringFoot['kind']]?: (
    foot: WiringFoot & { readonly kind: Kind },
    from: PartsFrom,
  ) => WiringFootShown | null;
};

const biggest = ({ works, choices, facts }: PartsFrom) =>
  biggerOf(choices, facts.models ?? [], works);

/** Every fault with where a press on it leads, for this person now. */
function faultRowsOf({ works, stands, editable }: PartsFrom) {
  const leads = stands ? footOfFault : footOfOffered;
  const faults = faultsShown(works).map((shown) => ({
    ...shown,
    leads: editable && leads(shown, works) !== null,
  }));
  return { faults, count: works.wiring.boxes.length };
}

/** Each part of the step, by its kind: `null` where there is nothing left for it to say. */
const PARTS: PartOf = {
  string: (foot, { works, facts, before, under }) => {
    const string = stringCardOf(works, foot, facts.rules, before, under);
    return string === null ? null : { kind: 'string', string };
  },
  shade: (foot, from) => {
    const { works, facts, shared, part } = from;
    const shade = shadeViewOf(works, foot.string, facts, shared, part);
    return shade === null ? null : { kind: 'shade', shade };
  },
  strings: (_foot, { works }) => ({
    ...{ kind: 'strings', strings: stringRowsOf(works), free: works.read.free.length },
    small: works.wiring.boxes.length === 0,
  }),
  box: (foot, { works, facts }) => {
    const box = boxCardOf(works, foot.box, facts);
    return box === null ? null : { kind: 'box', box };
  },
  boxes: ({ near = null }, { works, facts, shared, share }) => {
    const { last, working, aim } = share;
    const counted = { now: shared.counted, last, working, aim };
    const boxes = boxesViewOf(works, facts.rules, counted, facts.models ?? []);
    // Of a big site a person who touched some inverters looks for those, not for the list of boards.
    const board = near && boxes.boards && boardNear(works, near, facts.rules);
    return board === null ? { kind: 'boxes', boxes, near } : { kind: 'board', board };
  },
  remove: (foot, from) => {
    const remove = removeViewOf(from.works, foot.box, from.shared, biggest(from));
    return remove === null ? null : { kind: 'remove', remove };
  },
  place: (foot, { works, facts }) => {
    const place = placeViewOf(works, foot.to, facts.rules);
    return place === null ? null : { kind: 'place', place };
  },
  cable: (foot, { works, facts }) => {
    const cable = cableCardOf(works, foot.cable, facts.rules);
    return cable === null ? null : { kind: 'cable', cable };
  },
  move: (foot, { works, move, before, dragged }) => ({
    ...{ kind: 'move', move: { ...moveViewOf(works, foot.thing, move, before), dragged } },
  }),
  free: (_foot, from) =>
    from.works.read.free.length === 0
      ? null
      : {
          kind: 'free',
          free: freeViewOf(
            from.works,
            from.joined,
            from.shared,
            biggest(from),
            smallOf(from.choices),
          ),
        },
  faults: (_foot, from) =>
    from.works.faults.length === 0 ? null : { kind: 'faults', ...faultRowsOf(from) },
  checks: (_foot, from) => {
    const { works, facts } = from;
    const { document, wiring, read, worked, cables } = works;
    const { saltKm, supply, rules } = facts;
    const { editable, stands } = from;
    const checks = wiringChecksOf({
      ...{ document, wiring, read, worked, cables, saltKm, supply, rules },
    }).map((check): CheckRow => {
      const leads = footOfCheck(check, works);
      return { check, leads: leads !== null && footOpens(leads, { stands, editable }) };
    });
    return { kind: 'checks', checks, ...faultRowsOf(from) };
  },
  diesel: (_foot, { works }) => ({ kind: 'diesel', has: works.wiring.diesel ?? null }),
  earth: (_foot, { facts }) => ({ kind: 'earth', pits: facts.rules.facts.earth.pits }),
  meter: (_foot, { facts, supply }) => ({
    ...{ kind: 'meter', now: facts.supply.phases, inOffer: false, ...supply },
  }),
  phases: (_foot, { works, facts, supply }) => {
    const phases = phasesViewOf(works, facts);
    return phases === null ? null : { kind: 'phases', phases, ...supply, inOffer: false };
  },
  load: (_foot, { works, facts, supply }) => {
    const load = loadViewOf(works, facts);
    return load === null ? null : { kind: 'load', load, ...supply };
  },
  battery: (foot, { works, facts, battery }) => {
    const card = batteryCardOf(works, battery, foot, facts.supply.phases ?? 3);
    return card === null ? null : { kind: 'battery', battery: card };
  },
  batteries: ({ pick }, { battery }) => ({
    ...{ kind: 'batteries', batteries: batteriesViewOf(battery, pick) },
  }),
  hybrid: (foot, { works, facts, battery }) => {
    const hybrid = hybridViewOf(works, battery, foot.box, facts.models ?? []);
    return hybrid === null ? null : { kind: 'hybrid', hybrid };
  },
  board: (foot, { works, facts }) => {
    const board = boardViewOf(works, foot.board, facts.rules);
    return board === null ? null : { kind: 'board', board };
  },
  shut_off: (_foot, { works, part, choices, choicesFailed }) => {
    const failed = part.failed || choicesFailed;
    const working = !failed && (part.working || choices === null);
    const shutOff = {
      ...{ parts: partsOffered(part), small: smallOf(choices), working, failed },
      swaps: swappedBy(works.wiring, part),
    };
    return { kind: 'shut_off', shutOff };
  },
  renew: ({ then }, { works }) => {
    const hand = new Set(handTaken(works.wiring, then));
    const nths = works.read.strings.flatMap((each) => (hand.has(each.string.id) ? [each.nth] : []));
    const stay = then.to !== 'fewer' && then.to !== 'small' && works.wiring.boxes.length > 0;
    const goes = (keep: boolean) => batteriesTaken(works.wiring, then, keep);
    const batteries = { keep: goes(true), all: goes(false) };
    return { kind: 'renew', strings: chipsOf(works.read, nths), stay, batteries };
  },
};

const spanOf = (panels: readonly number[]): readonly [number, number] => [
  Math.min(...panels),
  Math.max(...panels),
];

/** How many parts of another model stand under panels, which the part found takes the place of. */
const swappedBy = (wiring: StudioWiring, { found }: WiringPartRead): number =>
  found === null || wiring.optimisers === undefined || samePart(wiring.optimisers, found.part)
    ? 0
    : optimisedPanels(wiring).size;

/** The small inverters that stand, by their model: how many of each. */
const smallInUse = ({ wiring, read }: WiringWorks, stands: boolean): readonly ModelInUse[] =>
  wiring.models.flatMap(({ id, item, spec }): readonly ModelInUse[] => {
    if (item === null || !isSmall(spec)) return [];
    const its = read.strings.filter(({ string: { to } }) => !endsOnBox(to) && to.line === id);
    const count = its.reduce((sum, { line }) => sum + (line?.units ?? 0), 0);
    const lines = {
      count: its.length,
      longest: Math.max(0, ...its.map(({ panels }) => panels.length)),
    };
    return [[item, stands ? { count, lines, panels: [1, 1], others: null } : null]];
  });
type ModelInUse = [string, ModelsInUse extends ReadonlyMap<string, infer Stands> ? Stands : never];

/** The models the list has first: of one inverter its own, else those of all. */
function modelsInUse(works: WiringWorks | null, one: number | null, stands: boolean): ModelsInUse {
  const boxes = works?.read.boxes ?? [];
  const mine = boxes.filter((_, at) => one === null || at === one);
  const rest = boxes.filter((load) => !mine.includes(load)).map(({ panels }) => panels);
  const others = rest.length === 0 ? null : spanOf(rest);
  const items = new Set(mine.flatMap(({ model }) => model.item ?? []));
  // Of two sizes each row says what its own inverters carry.
  const used = [...items].map((item): ModelInUse => {
    const its = mine.flatMap(({ model, panels }) => (model.item === item ? [panels] : []));
    const mineOf = { count: its.length, lines: null, panels: spanOf(its), others };
    return [item, stands ? mineOf : null];
  });
  return new Map([...used, ...(works === null || one !== null ? [] : smallInUse(works, stands))]);
}

/** The list of models: for one of several inverters, or for all of them. */
function modelsPartOf(
  one: BoxId | null,
  from: Omit<PartsFrom, 'works'> & { readonly works: WiringWorks | null },
): WiringFootShown {
  const boxes = from.works?.wiring.boxes ?? [];
  const at = boxes.findIndex(({ id }) => id === one);
  const { choices, facts } = from;
  const used = modelsInUse(from.works, at < 0 ? null : at, from.stands);
  return {
    kind: 'models',
    models: choices === null ? null : modelRowsOf(choices, facts.models ?? [], used),
    nth: at < 0 ? null : at + 1,
    others: at < 0 ? 0 : boxes.length - 1,
    failed: from.choicesFailed,
  };
}

/** The part of the step at the foot, as the page shows it; `null` where its thing is gone. */
export function wiringPartOf(
  foot: WiringFoot,
  from: Omit<PartsFrom, 'works'> & { readonly works: WiringWorks | null },
): WiringFootShown | null {
  const { works, facts } = from;
  if (foot.kind === 'number') {
    const now = facts.air.kind === 'known' ? facts.air.air : null;
    const air = { now, ours: facts.airOurs };
    const number = numberViewOf(foot.number, {
      ...{ works, air, start: AIR_START, units: from.units, rules: facts.rules },
    });
    return number === null ? null : { kind: 'number', number };
  }
  if (foot.kind === 'models') return modelsPartOf(foot.one, from);
  if (works === null) return null;
  // One function a kind: the kind of the part picks the one that takes it.
  const part = PARTS[foot.kind] as
    | ((foot: WiringFoot, from: PartsFrom) => WiringFootShown | null)
    | undefined;
  return part?.(foot, { ...from, works }) ?? null;
}
