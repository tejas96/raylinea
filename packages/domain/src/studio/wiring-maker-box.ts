import type { WiringAir } from './wiring';
import {
  type BoxFacts,
  type InverterInput,
  inverterInputsOf,
  type StringSpan,
  stringSpanOf,
  stringsOnInput,
  type WiringRules,
  type WiringSpot,
} from './wiring-lengths';
import { type BoxFit, boxFitter, type InputClass, type SortedPiece } from './wiring-maker-cut';
import type { PanelSort } from './wiring-maker-groups';

/**
 * An inverter as the wiring maker weighs it against the panels of a roof (`T-M05-006`): how long its
 * strings may be, how many each input takes, and how many panels suit its kW.
 */

/** Panels of an inverter, counted in panels of the design's first sort; all numbers whole there. */
export interface PanelsBand {
  readonly from: number;
  readonly to: number;
}

/** An inverter as the maker weighs it: one for each model, and for each one that has strings that stay. */
export interface MakerBox {
  readonly spec: BoxFacts;
  /** The part of the roof it asks for, beside the others: its kW less what it already holds. */
  readonly shareKw: number;
  /** How many panels it already holds, on strings that stay. */
  readonly holds: number;
  readonly inputs: readonly InputClass[];
  readonly inputCount: number;
  /** By sort: how many panels a string of it may have; `null` where none fits. */
  readonly spans: readonly (StringSpan | null)[];
  /** Its shortest string, of any panel here. */
  readonly least: number;
  /** The panels that suit its kW, and the most its datasheet lets it have. */
  readonly band: PanelsBand;
  readonly most: number;
  readonly fit: (pieces: readonly SortedPiece[]) => BoxFit;
}

/** Inputs that take as many strings of every sort of panel are one class; those that take the most first. */
function inputClasses(
  inputs: readonly InverterInput[],
  sorts: readonly PanelSort[],
  taken: ReadonlySet<number>,
  rules: WiringRules,
): readonly InputClass[] {
  const classes = new Map<string, { inputs: number[]; rooms: readonly number[] }>();
  for (const [i, input] of inputs.entries()) {
    const rooms = sorts.map(({ kind }) => stringsOnInput(input, kind.spec, rules));
    if (taken.has(i) || rooms.every((room) => room === 0)) continue;
    const key = rooms.join();
    const held = classes.get(key);
    if (held === undefined) classes.set(key, { inputs: [i], rooms });
    else held.inputs.push(i);
  }
  return [...classes.values()].sort((a, b) => (b.rooms[0] ?? 0) - (a.rooms[0] ?? 0));
}

const PERCENT = 100;
const W_PER_KW = 1000;
/** Panels of this share of an inverter's kW suit it best, in percent. */
export const BEST_PERCENT = 115;
/** Where a market names no band, these are the panels that suit an inverter, in percent of its kW. */
export const BAND_ELSE = { from: 80, to: 130 };
const HAIR = 1e-9;

/** One panel's kW; a panel whose datasheet names none counts as nothing. */
export const panelKw = (sort: PanelSort | undefined): number =>
  (sort?.kind.spec.watt ?? 0) / W_PER_KW;

/** What an inverter already holds, on strings the maker leaves as they are. */
export interface BoxHeld {
  readonly inputs: ReadonlySet<number>;
  readonly kw: number;
}

/** What a box is worked out for: the panels there are, the site's air and the rules. */
export interface BoxesFor {
  readonly sorts: readonly PanelSort[];
  readonly air: Pick<WiringAir, 'coldC' | 'hotC'>;
  readonly rules: WiringRules;
  readonly spots?: readonly WiringSpot[];
}

/**
 * An inverter as the maker weighs it against the panels of this roof; `null` while its datasheet names no
 * kW. One that no string fits has no input that takes one.
 */
export function makerBoxOf(
  spec: BoxFacts,
  { sorts, air, rules, spots }: BoxesFor,
  held: BoxHeld = { inputs: new Set(), kw: 0 },
): MakerBox | null {
  const { acKw } = spec;
  const unitKw = panelKw(sorts[0]);
  if (acKw == null || acKw <= 0 || unitKw <= 0) return null;
  const spans = sorts.map(({ kind, hold }) => {
    const span = stringSpanOf(kind.spec, hold, spec, air, rules, spots);
    return span !== null && span.least <= span.most ? span : null;
  });
  const inputs = inputClasses(inverterInputsOf(spec, rules), sorts, held.inputs, rules);
  const holds = held.kw / unitKw;
  const sheet = spec.maxPanelKw == null ? Number.POSITIVE_INFINITY : spec.maxPanelKw / unitKw;
  const { from, to } = rules.bandPercent ?? BAND_ELSE;
  const panelsAt = (percent: number) => (acKw * percent) / PERCENT / unitKw;
  const most = Math.floor(sheet - holds + HAIR);
  const leasts = spans.flatMap((span) => (span === null ? [] : [span.least]));
  return {
    spec,
    shareKw: Math.max(acKw - (held.kw * PERCENT) / BEST_PERCENT, acKw * HAIR),
    holds,
    inputs,
    inputCount: inputs.reduce((sum, each) => sum + each.inputs.length, 0),
    spans,
    least: Math.min(...leasts, Number.POSITIVE_INFINITY),
    band: {
      from: Math.max(0, Math.ceil(panelsAt(from) - holds - HAIR)),
      to: Math.min(Math.floor(panelsAt(to) - holds + HAIR), most),
    },
    most,
    fit: boxFitter(inputs, spans),
  };
}
