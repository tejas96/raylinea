import {
  type BoxId,
  batteryAt,
  batteryHoldsKwh,
  cableNameOf,
  countedKw,
  endsOnBox,
  keepsBatteries,
  type ModelLine,
  ownInputOf,
  panelKey,
  panelsComingOff,
  panelsOfRuns,
  panelsUnder,
  type RenewFor,
  type StringId,
  type StudioWiring,
  type SunKept,
  type WiredBattery,
} from '@raylinea/domain';
import type { WiringCounted } from '@raylinea/domain/studio-kernel';
import type { InverterOffered } from './inverter-kind-of';
import type { WiringFacts } from './use-wiring-facts';
import type { JoinedRead } from './use-wiring-joined';
import type { WiringPartRead } from './use-wiring-optimisers';
import type { WiringWorks } from './use-wiring-works';
import type {
  BatteriesGo,
  FreeView,
  LoadView,
  PhasesView,
  RemoveView,
  RenewView,
  ShadeView,
} from './wiring-ask-shown';
import { chipOf, chipsOf, handTaken } from './wiring-bar-view';
import { type InverterNamed, inverterNamed } from './wiring-inverter-name';
import type { PartsOffered } from './wiring-parts-shown';
import { batteriesTaken, handStaying, lostBy } from './wiring-share-ask';

/** The questions of the step that change more than one thing: each says all it changes before its yes. */

/** The roof shared anew, as the question asks it before its yes. */
interface Shared {
  readonly counted: WiringCounted | null;
  readonly working: boolean;
  readonly failed: boolean;
}

type Bigger = (InverterNamed & { readonly key: string; readonly count: number }) | null;

/** One inverter that takes every panel, the first of the list that suits the roof. */
export function biggerOf(
  lines: readonly ModelLine[] | null,
  models: readonly InverterOffered[],
  { read, wiring }: WiringWorks,
  phases: 1 | 3 | null,
): Bigger {
  // The one that stands may take them all with new strings; it is not a bigger one.
  const stands = Math.max(0, ...read.boxes.map(({ model }) => inverterNamed(model).kw ?? 0));
  for (const line of lines ?? []) {
    if (!('count' in line) || line.count !== 1 || line.left > 0 || line.load !== 'right') continue;
    const model = models.find(({ key }) => key === line.key);
    if (model === undefined || !keepsBatteries(wiring, model, phases ?? 3)) continue;
    const named = inverterNamed(model);
    if ((named.kw ?? 0) > stands) return { ...named, key: line.key, count: 1 };
  }
  return null;
}

/** A small inverter that takes every panel of the roof, the first of the list. */
export const smallOf = (lines: readonly ModelLine[] | null): string | null =>
  lines?.find((line) => 'units' in line && line.left === 0)?.key ?? null;

/** How many panels one of the others would have, the fewest and the most; `null` where they cannot. */
function afterOf(counted: WiringCounted | null): readonly [number, number] | null {
  if (counted === null || !counted.answer.ok) return null;
  const { plan } = counted.answer.laid;
  // Past what one of them takes the design is red: that is no place for them.
  if (plan.left.length > 0 || plan.boxes.some(({ over }) => over)) return null;
  const panels = plan.boxes.map((box) => box.panels);
  return panels.length === 0 ? null : [Math.min(...panels), Math.max(...panels)];
}

/** Whether no string that shade pulls down shares its input with another one. */
function eachAlone({ strings }: StudioWiring, shades: ReadonlyMap<string, number>): boolean {
  const on = strings.map(({ to }) => JSON.stringify(to));
  return strings.every(({ runs }, i) => {
    const panels = panelsOfRuns(runs);
    const dark = panels.filter((panel) => shades.has(panelKey(panel))).length;
    const pulled = dark > 0 && dark < panels.length;
    return !pulled || on.filter((to) => to === on[i]).length === 1;
  });
}

/** The part found for some panels, as its card names it. */
export const partsOffered = ({ found }: WiringPartRead): PartsOffered | null =>
  found === null
    ? null
    : { count: found.panels.length, brand: found.part.brand, model: found.part.model };

/**
 * The shade on a string, and what to do about it: a free input of its inverter, else inverters enough that it
 * stands on an input of its own, where it shares one now; `null` once nothing pulls it down any more.
 */
export function shadeViewOf(
  { document, read, faults, wiring }: WiringWorks,
  id: StringId,
  { shades, rules }: Pick<WiringFacts, 'shades' | 'rules'>,
  more: Shared,
  part: WiringPartRead,
): ShadeView | null {
  const mine = read.strings.find(({ string }) => string.id === id);
  const fault = faults.find((each) => each.kind === 'shaded' && each.string === mine?.nth);
  if (mine === undefined || fault?.kind !== 'shaded') return null;
  const card = {
    ...{ string: chipOf(mine), panels: fault.panels, lessPercent: fault.lessPercent },
    parts: partsOffered(part),
  };
  const input = ownInputOf(document, wiring, id, rules);
  if (input !== null) {
    return { ...card, own: input + 1, more: null, working: false, failed: false };
  }
  const own = {
    ...{ ...card, own: null },
    working: more.working || part.working,
    failed: more.failed || part.failed,
  };
  const answer = more.counted?.answer;
  if (eachAlone(wiring, shades) || !answer?.ok) return { ...own, more: null };
  const { wiring: laid, plan } = answer.laid;
  const [model] = laid.models;
  const good = laid.models.length === 1 && plan.left.length === 0 && eachAlone(laid, shades);
  if (!good || model === undefined) return { ...own, more: null };
  return { ...own, more: { count: laid.boxes.length, kw: inverterNamed(model).kw } };
}

/** Whether a person bent the inverter's own cable, or the cable of a string on it. */
function bentOn({ wiring, read }: WiringWorks, box: BoxId): boolean {
  const mine = read.strings.filter(({ string }) => endsOnBox(string.to) && string.to.box === box);
  const cables = new Set([
    cableNameOf({ of: 'box', box }),
    ...mine.map(({ string }) => cableNameOf({ of: 'string', string: string.id })),
  ]);
  return (wiring.bends ?? []).some(({ cable, points }) => points.length > 0 && cables.has(cable));
}

/** The batteries that go, as a card says them. */
export function batteriesGo(batteries: readonly WiredBattery[]): BatteriesGo {
  const [only, ...others] = batteries;
  const one = only !== undefined && others.length === 0;
  return one ? { count: 1, kwh: batteryHoldsKwh(only) } : { count: batteries.length, kwh: null };
}

export function removeViewOf(
  works: WiringWorks,
  box: BoxId,
  shared: Shared,
  bigger: Bigger,
): RemoveView | null {
  const { read } = works;
  const load = read.boxes.find((each) => each.box.id === box);
  if (load === undefined) return null;
  const after = afterOf(shared.counted);
  const battery = batteryAt(works.wiring, box);
  return {
    ...{ box, nth: load.nth, panels: load.panels, others: read.boxes.length - 1, after },
    ...{ bent: bentOn(works, box), battery: batteriesGo(battery === null ? [] : [battery]) },
    bigger: after === null ? bigger : null,
    ...{ working: shared.working, failed: shared.failed },
  };
}

/** What a person made themself that a new share takes: they say first what stays. */
export function renewViewOf({ wiring, read }: WiringWorks, then: RenewFor): RenewView {
  const chips = (ids: readonly StringId[]) => {
    const hand = new Set(ids);
    const nths = read.strings.flatMap((each) => (hand.has(each.string.id) ? [each.nth] : []));
    return chipsOf(read, nths);
  };
  const anew = then.to === 'small' || (then.to === 'offer' && then.onMeter);
  const goes = (keep: boolean) => batteriesGo(batteriesTaken(wiring, then, keep));
  return {
    strings: chips(handTaken(wiring, then)),
    stay: anew || wiring.boxes.length === 0 ? [] : chips(handStaying(wiring, then, read)),
    lost: lostBy(then),
    batteries: { keep: goes(true), all: goes(false) },
  };
}

export function freeViewOf(
  works: WiringWorks,
  /** The string that takes them all, looked for once: on a big site that takes a while. */
  joined: JoinedRead | null,
  empty: FreeView['empty'],
  /** The roof shared over one inverter more. */
  more: Shared,
  bigger: Bigger,
  small: string | null,
): FreeView {
  const { read } = works;
  const mine = read.strings.find(({ string }) => string.id === joined?.string);
  const kwEach = read.panels === 0 ? 0 : read.panelKw / read.panels;
  const stay = read.panels - read.free.length;
  const [chip] = mine === undefined ? [] : chipsOf(read, [mine.nth]);
  // Where a string takes them all, or an inverter that stands, no other inverter is a question.
  const known = empty?.panels === read.free.length || (joined !== null && chip !== undefined);
  const asked = known ? { working: false, failed: joined?.failed === true } : more;
  return {
    ...{ panels: read.free.length, all: read.panels, stay, stayKw: stay * kwEach },
    join: chip === undefined ? null : { ...chip, moreM: joined?.moreM ?? null },
    empty,
    count: read.boxes.length,
    one: more.counted?.answer.ok && more.counted.answer.laid.plan.left.length === 0 ? 'more' : null,
    ...{ bigger, small },
    ...{ working: asked.working, failed: asked.failed },
  };
}

/** One panel's kW, over the whole design. */
const kwOfOne = ({ read }: WiringWorks): number =>
  read.panels === 0 ? 0 : read.panelKw / read.panels;

/** How many panels do stay where at most `most` may; `null` where that takes none off, or all. */
function stayingOf(
  { document, read }: WiringWorks,
  most: number | null,
  sunOf: SunKept,
): number | null {
  if (most === null || most <= 0 || most >= read.panels) return null;
  const stay = read.panels - panelsComingOff(document.panels?.rows ?? [], most, sunOf).length;
  return stay > 0 ? stay : null;
}

export function phasesViewOf(
  works: WiringWorks,
  { rules, sunOf, fewer }: Pick<WiringFacts, 'rules' | 'sunOf' | 'fewer'>,
): PhasesView | null {
  const mostKw = rules.facts.supply.onePhaseUnderKw;
  if (mostKw === null) return null;
  const { panels } = works.read;
  const kwEach = kwOfOne(works);
  // The meter takes less than this, so the last panel may not reach it.
  const stay = kwEach > 0 ? Math.max(0, Math.ceil(mostKw / kwEach) - 1) : 0;
  return { mostKw, panels, stay: stayingOf(works, stay, sunOf), more: fewer !== null };
}

export function loadViewOf(
  works: WiringWorks,
  { rules, sunOf, fewer, supply }: Pick<WiringFacts, 'rules' | 'sunOf' | 'fewer' | 'supply'>,
): LoadView | null {
  const { loadKw } = supply;
  if (loadKw === null) return null;
  const { panels } = works.read;
  const kw = Math.max(countedKw(works.read, rules), 0);
  const stay = panelsUnder(loadKw, kwOfOne(works), rules.facts.powerCompany);
  return {
    ...{ loadKw, panels, stay: stayingOf(works, stay, sunOf) },
    ...{ kw, askKw: Math.ceil(kw), more: fewer !== null },
  };
}
