import {
  type MeasurementSystem,
  type StudioWiring,
  type WiringFoot,
  wiringChecksOf,
} from '@raylinea/domain';
import type { ModelLine, WiringCounted } from '@raylinea/domain/studio-kernel';
import type { WiringFacts } from './use-wiring-facts';
import type { useWiringMove } from './use-wiring-move';
import type { WiringShare } from './use-wiring-share';
import type { WiringWorks } from './use-wiring-works';
import { biggerOf, freeViewOf, loadViewOf, phasesViewOf, removeViewOf } from './wiring-ask-views';
import { chipsOf, handStrings } from './wiring-bar-view';
import { boxCardOf, boxesViewOf, placeViewOf } from './wiring-box-view';
import { cableCardOf } from './wiring-cable-view';
import { faultsShown } from './wiring-fault-shown';
import { footOpens } from './wiring-foot-of';
import { moveViewOf } from './wiring-move-view';
import { numberViewOf } from './wiring-number-view';
import { modelRowsOf } from './wiring-offer-view';
import { footOfCheck, footOfFault, footOfOffered } from './wiring-open-acts';
import type { CheckRow, WiringFootShown } from './wiring-screen-view';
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
  readonly supply: { readonly pending: boolean; readonly failed: boolean };
  /** What the catalog's inverters are on this roof, while a part that needs them stands. */
  readonly choices: readonly ModelLine[] | null;
  readonly choicesFailed: boolean;
  /** The roof shared anew, as the part at the foot asks it. */
  readonly shared: { readonly counted: WiringCounted | null; readonly working: boolean };
  readonly units: MeasurementSystem;
  readonly editable: boolean;
  /** The wiring that stands is on the screen, and not an offer. */
  readonly stands: boolean;
  /** The wiring as the string's card opened: once another one stands, every string shows. */
  readonly before: StudioWiring | null;
  /** What the part on top was opened from; `null`: from the house or the bar. */
  readonly under: WiringFoot['kind'] | null;
}

type PartOf = {
  readonly [Kind in WiringFoot['kind']]?: (
    foot: WiringFoot & { readonly kind: Kind },
    from: PartsFrom,
  ) => WiringFootShown | null;
};

const biggest = ({ choices, facts }: PartsFrom) => biggerOf(choices, facts.models ?? []);

/** Every fault with where a press on it leads, for this person now. */
function faultRowsOf({ works, stands, editable }: PartsFrom) {
  const leads = stands ? footOfFault : footOfOffered;
  const faults = faultsShown(works).map((shown) => ({
    ...shown,
    leads: editable && leads(shown.fault, works) !== null,
  }));
  return { faults, count: works.wiring.boxes.length };
}

/** Each part of the step, by its kind: `null` where there is nothing left for it to say. */
const PARTS: PartOf = {
  string: (foot, { works, facts, before, under }) => {
    const string = stringCardOf(works, foot.string, facts.rules, before, under === 'checks');
    return string === null ? null : { kind: 'string', string };
  },
  strings: (_foot, { works }) => ({
    ...{ kind: 'strings', strings: stringRowsOf(works), free: works.read.free.length },
  }),
  box: (foot, { works, facts }) => {
    const box = boxCardOf(works, foot.box, facts.rules);
    return box === null ? null : { kind: 'box', box };
  },
  boxes: (_foot, { works, facts, shared, share }) => {
    const counted = { now: shared.counted, last: share.last, working: share.working };
    return { kind: 'boxes', boxes: boxesViewOf(works, facts.rules, counted, facts.models ?? []) };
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
  move: (foot, { works, move }) => ({ kind: 'move', move: moveViewOf(works, foot.thing, move) }),
  free: (_foot, from) =>
    from.works.read.free.length === 0
      ? null
      : {
          kind: 'free',
          free: freeViewOf(from.works, from.facts.rules, from.shared, biggest(from)),
        },
  faults: (_foot, from) =>
    from.works.faults.length === 0 ? null : { kind: 'faults', ...faultRowsOf(from) },
  checks: (_foot, from) => {
    const { works, facts } = from;
    const { document, wiring, read, worked } = works;
    const { saltKm, rules } = facts;
    const { editable, stands } = from;
    const checks = wiringChecksOf({ document, wiring, read, worked, saltKm, rules }).map(
      (check): CheckRow => {
        const leads = footOfCheck(check, works);
        return { check, leads: leads !== null && footOpens(leads, { stands, editable }) };
      },
    );
    return { kind: 'checks', checks, ...faultRowsOf(from) };
  },
  diesel: (_foot, { works }) => ({ kind: 'diesel', has: works.wiring.diesel ?? null }),
  earth: (_foot, { facts }) => ({ kind: 'earth', pits: facts.rules.facts.earth.pits }),
  phases: (_foot, { works, facts, supply }) => {
    const phases = phasesViewOf(works, facts.rules);
    return phases === null ? null : { kind: 'phases', phases, ...supply };
  },
  load: (_foot, { works, facts, supply }) => {
    const load = loadViewOf(works, facts.supply, facts.rules);
    return load === null ? null : { kind: 'load', load, ...supply };
  },
  renew: (_foot, { works }) => {
    const hand = new Set(handStrings(works.wiring));
    const nths = works.read.strings.flatMap((each) => (hand.has(each.string.id) ? [each.nth] : []));
    return { kind: 'renew', strings: chipsOf(works.read, nths) };
  },
};

/** The part of the step at the foot, as the page shows it; `null` where its thing is gone. */
export function wiringPartOf(
  foot: WiringFoot,
  from: Omit<PartsFrom, 'works'> & { readonly works: WiringWorks | null },
): WiringFootShown | null {
  const { works, facts, choices } = from;
  if (foot.kind === 'number') {
    const now = facts.air.kind === 'known' ? facts.air.air : null;
    const air = { now, ours: facts.airOurs };
    const number = numberViewOf(foot.number, works, air, AIR_START, from.units);
    return number === null ? null : { kind: 'number', number };
  }
  if (foot.kind === 'models') {
    const used = new Set(works?.wiring.models.flatMap(({ item }) => item ?? []));
    const at = works?.wiring.boxes.findIndex(({ id }) => id === foot.one) ?? -1;
    return {
      kind: 'models',
      models: choices === null ? null : modelRowsOf(choices, facts.models ?? [], used),
      nth: at < 0 ? null : at + 1,
      failed: from.choicesFailed,
    };
  }
  if (works === null) return null;
  // One function a kind: the kind of the part picks the one that takes it.
  const part = PARTS[foot.kind] as
    | ((foot: WiringFoot, from: PartsFrom) => WiringFootShown | null)
    | undefined;
  return part?.(foot, { ...from, works }) ?? null;
}
