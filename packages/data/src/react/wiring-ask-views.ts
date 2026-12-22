import {
  type BoxId,
  countedKw,
  freeJoined,
  panelsUnder,
  type WiringRules,
  type WiringSupply,
} from '@raylinea/domain';
import type { ModelLine, WiringCounted } from '@raylinea/domain/studio-kernel';
import type { InverterOffered } from './inverter-kind-of';
import type { WiringWorks } from './use-wiring-works';
import { chipsOf } from './wiring-bar-view';
import type { InverterNamed } from './wiring-offer-shown';
import { inverterNamed } from './wiring-offer-view';
import type { FreeView, LoadView, PhasesView, RemoveView } from './wiring-parts-shown';

/** The questions of the step that change more than one thing: each says all it changes before its yes. */

type Bigger = (InverterNamed & { readonly key: string; readonly count: number }) | null;

/** One inverter that takes every panel, the first of the list that suits the roof. */
export function biggerOf(
  lines: readonly ModelLine[] | null,
  models: readonly InverterOffered[],
): Bigger {
  for (const line of lines ?? []) {
    if ('why' in line || line.count !== 1 || line.left > 0 || !line.inBand) continue;
    const model = models.find(({ key }) => key === line.key);
    if (model !== undefined) return { ...inverterNamed(model), key: line.key, count: 1 };
  }
  return null;
}

/** How many panels one of the others would have, the fewest and the most; `null` where they cannot. */
function afterOf(counted: WiringCounted | null, over: boolean): readonly [number, number] | null {
  if (counted === null || !counted.answer.ok || over) return null;
  const { plan } = counted.answer.laid;
  if (plan.left.length > 0) return null;
  const panels = plan.boxes.map((box) => box.panels);
  return panels.length === 0 ? null : [Math.min(...panels), Math.max(...panels)];
}

export function removeViewOf(
  { read }: WiringWorks,
  box: BoxId,
  shared: { readonly counted: WiringCounted | null; readonly working: boolean },
  bigger: Bigger,
): RemoveView | null {
  const load = read.boxes.find((each) => each.box.id === box);
  if (load === undefined) return null;
  const after = afterOf(shared.counted, false);
  return {
    ...{ box, nth: load.nth, panels: load.panels, others: read.boxes.length - 1, after },
    bigger: after === null ? bigger : null,
    working: shared.working,
  };
}

export function freeViewOf(
  works: WiringWorks,
  rules: WiringRules,
  /** The roof shared over one inverter more. */
  more: { readonly counted: WiringCounted | null; readonly working: boolean },
  bigger: Bigger,
): FreeView {
  const { document, wiring, read } = works;
  const joined = freeJoined(document, wiring, read.free, rules);
  const mine = read.strings.find(({ string }) => string.id === joined?.string);
  const kwEach = read.panels === 0 ? 0 : read.panelKw / read.panels;
  const stay = read.panels - read.free.length;
  return {
    ...{ panels: read.free.length, all: read.panels, stay, stayKw: stay * kwEach },
    join: mine === undefined ? null : (chipsOf(read, [mine.nth])[0] ?? null),
    count: read.boxes.length,
    one: more.counted?.answer.ok && more.counted.answer.laid.plan.left.length === 0 ? 'more' : null,
    bigger,
    working: more.working,
  };
}

/** One panel's kW, over the whole design. */
const kwOfOne = ({ read }: WiringWorks): number =>
  read.panels === 0 ? 0 : read.panelKw / read.panels;

export function phasesViewOf(works: WiringWorks, rules: WiringRules): PhasesView | null {
  const mostKw = rules.facts.supply.onePhaseUnderKw;
  if (mostKw === null) return null;
  const { panels } = works.read;
  const kwEach = kwOfOne(works);
  // The meter takes less than this, so the last panel may not reach it.
  const stay = kwEach > 0 ? Math.max(0, Math.ceil(mostKw / kwEach) - 1) : 0;
  return { mostKw, panels, stay: stay > 0 && stay < panels ? stay : null };
}

export function loadViewOf(
  works: WiringWorks,
  { loadKw }: WiringSupply,
  rules: WiringRules,
): LoadView | null {
  if (loadKw === null) return null;
  const { panels } = works.read;
  const kw = Math.max(countedKw(works.read, rules), 0);
  const stay = panelsUnder(loadKw, kwOfOne(works), rules.facts.powerCompany);
  return {
    ...{ loadKw, panels, stay: stay !== null && stay < panels ? stay : null },
    ...{ kw, askKw: Math.ceil(kw) },
  };
}
