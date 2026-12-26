import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import { between } from './roof-shape';
import { endsOnBox, type StudioWiring } from './wiring';
import { stringPainted } from './wiring-hand-inputs';
import type { BoxId, StringId } from './wiring-ids';
import { freeInputsOf, takes } from './wiring-join';
import type { WiringRules } from './wiring-lengths';
import { wiringReadOf } from './wiring-reads';
import { inputCut, inputGain } from './wiring-recut';
import type { PanelAt } from './wiring-runs';
import { alikeOf, wiringSiteOf } from './wiring-site';
import { inputFitOf, type WiringWork, wiringOfWork, wiringWorkOf } from './wiring-work';

/** So many strings are tried, the nearest first: more would keep a person waiting. */
const TRIED = 24;

/** Panels on no string that joined one. */
export interface FreeJoined {
  readonly string: StringId;
  readonly wiring: StudioWiring;
}

/**
 * Panels on no string put on the nearest string that takes them all with nothing wrong after:
 * the lead to it may be long, which is why the maker left them. `null` where none does.
 */
export function freeJoined(
  document: StudioDocument,
  wiring: StudioWiring,
  free: readonly PanelAt[],
  rules: WiringRules,
): FreeJoined | null {
  if (free.length === 0) return null;
  const { strings } = wiringReadOf(document, wiring, rules);
  const { spot } = wiringSiteOf(document);
  const spots = free.map(spot);
  const near = strings
    .filter(({ span, panels }) => span !== null && panels.length + free.length <= span.most)
    .map(({ string, panels }) => ({ string, farM: farOf(spots, panels.map(spot)) }))
    .sort((a, b) => a.farM - b.farM);
  for (const { string } of near.slice(0, TRIED)) {
    const next = stringPainted(document, wiring, string.id, free, true, rules);
    const after = wiringReadOf(document, next, rules);
    const mine = after.strings.find((each) => each.string.id === string.id);
    const box = after.boxes.find(({ nth }) => nth === mine?.box);
    // What is wrong elsewhere in the design is not this string's.
    const good = mine?.faults.length === 0 && box?.over === false;
    if (good && after.free.length === 0) return { string: string.id, wiring: next };
  }
  return null;
}

const farOf = (some: readonly GroundPoint[], others: readonly GroundPoint[]): number =>
  Math.min(...some.flatMap((a) => others.map((b) => between(a, b))));

/** An inverter that had no string, with new ones of the panels that were on none. */
export interface EmptyFilled {
  /** By its place among the inverters, from 1. */
  readonly nth: number;
  /** So many of the panels went on it. */
  readonly panels: number;
  readonly wiring: StudioWiring;
}

/** Panels on no string as new strings of an inverter that has none yet; `null` where none stands, or none takes any. */
export function emptyFilled(
  document: StudioDocument,
  wiring: StudioWiring,
  free: readonly PanelAt[],
  rules: WiringRules,
): EmptyFilled | null {
  const strung = new Set(wiring.strings.flatMap(({ to }) => (endsOnBox(to) ? [to.box] : [])));
  let best: EmptyFilled | null = null;
  for (const [i, { id }] of wiring.boxes.entries()) {
    if (strung.has(id)) continue;
    if (best?.panels === free.length) break;
    const work = wiringWorkOf(document, wiring, rules);
    const groups = [...alikeOf(work.site, free)].sort((a, b) => b.length - a.length);
    const left = groups.reduce((sum, group) => sum + leftOf(work, id, group), 0);
    const panels: number = free.length - left;
    if (panels > (best?.panels ?? 0)) best = { nth: i + 1, panels, wiring: wiringOfWork(work) };
  }
  return best;
}

/** Panels that may share a string, on the free inputs of an inverter in equal parts; how many stay on none. */
function leftOf(work: WiringWork, box: BoxId, panels: readonly PanelAt[]): number {
  let left = panels;
  const inputs = freeInputsOf(work, box);
  for (const [i, to] of inputs.entries()) {
    const [like] = left;
    const fit = like === undefined ? null : inputFitOf(work, to, like);
    if (like === undefined || fit === null || fit.room === 0 || fit.span.most < 1) continue;
    const strings = Math.ceil(left.length / fit.span.most);
    const most = Math.min(fit.room, Math.ceil(strings / (inputs.length - i)));
    const even = Math.ceil((left.length * most) / strings);
    // Too few for equal parts: as many as fit on this one, and the rest stay on none.
    const mine = even < most * fit.span.least ? Math.min(left.length, most * fit.span.most) : even;
    const more = { panels: left.slice(0, mine), most };
    if (!takes(work, box, like, inputGain(work, to, more), true)) continue;
    left = [...(inputCut(work, to, more) ?? more.panels), ...left.slice(mine)];
  }
  return left.length;
}
