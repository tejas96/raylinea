import type { PanelFacts, PanelRow } from './panels';
import {
  endsOnBox,
  type InverterFacts,
  type PanelRun,
  type StringOnLine,
  type StudioWiring,
  type WiredString,
  type WiringAir,
} from './wiring';
import { panelVoltsOf, type WiringRules } from './wiring-lengths';
import { type PanelAt, panelsOfRuns } from './wiring-runs';

/**
 * Small inverters under the panels: which panels they work with, and the AC lines their
 * power goes down on. A line takes as many as its datasheet says, never a number of ours.
 */

export type SmallFacts = Extract<InverterFacts, { readonly kind: 'micro_inverter' }>;

export const isSmall = (spec: InverterFacts): spec is SmallFacts => spec.kind === 'micro_inverter';

/** How many panels one unit takes, and the most units on one line; `null` while the datasheet does not say. */
export function lineShape({ panels, maxOnLine }: Pick<SmallFacts, 'panels' | 'maxOnLine'>): {
  readonly unit: number;
  readonly most: number;
} | null {
  return maxOnLine == null ? null : { unit: Math.max(1, panels ?? 1), most: maxOnLine };
}

/** The most panels one line takes; `null` while the datasheet does not say. */
export function mostOnLine(spec: Pick<SmallFacts, 'panels' | 'maxOnLine'>): number | null {
  const shape = lineShape(spec);
  return shape === null ? null : shape.unit * shape.most;
}

/** The units under so many panels. */
export const unitsUnder = (
  { panels }: Pick<SmallFacts, 'panels'>,
  under: readonly PanelAt[],
): number => Math.ceil(under.length / Math.max(1, panels ?? 1));

/** The units under the panels of some runs. */
export const unitsOf = (spec: Pick<SmallFacts, 'panels'>, runs: readonly PanelRun[]): number =>
  unitsUnder(spec, panelsOfRuns(runs));

/** A panel on a small inverter: its volts on the coldest dawn and its short-circuit amps, beside the most it takes. */
export interface SmallFit {
  readonly coldV: number;
  readonly shortA: number;
  /** `null` while the inverter's datasheet does not say. */
  readonly mostV: number | null;
  readonly mostShortA: number | null;
  /** What of the panel does not suit it; `null`: it works. */
  readonly over: 'volts' | 'short' | 'power' | null;
}

/** `null` while the panel's datasheet does not say its power, its volts or its amps. */
export function smallFitOf(
  spec: SmallFacts,
  panel: PanelFacts,
  hold: PanelRow['hold'],
  air: Pick<WiringAir, 'coldC' | 'hotC'>,
  rules: WiringRules,
): SmallFit | null {
  const { watt, iscA: shortA } = panel;
  const volts = panelVoltsOf(panel, hold, air, rules);
  if (watt === null || shortA === null || volts === null) return null;
  const { coldV } = volts;
  const [mostV, mostShortA] = [spec.maxDcV ?? null, spec.maxShortCircuitA ?? null];
  const fit = { coldV, shortA, mostV, mostShortA };
  if (coldV > (mostV ?? Number.POSITIVE_INFINITY)) return { ...fit, over: 'volts' };
  if (shortA > (mostShortA ?? Number.POSITIVE_INFINITY)) return { ...fit, over: 'short' };
  const suits =
    watt >= (spec.minPanelW ?? 0) && watt <= (spec.maxPanelW ?? Number.POSITIVE_INFINITY);
  return { ...fit, over: suits ? null : 'power' };
}

/** How much of what a small inverter takes a panel uses: the nearer of its two limits. */
const smallShare = ({ coldV, shortA, mostV, mostShortA }: SmallFit): number =>
  Math.max(
    coldV / (mostV ?? Number.POSITIVE_INFINITY),
    shortA / (mostShortA ?? Number.POSITIVE_INFINITY),
  );

/** The one to look at first: one that does not work, one with a limit nobody says, then the nearest to a limit. */
export function smallFirst(fits: readonly SmallFit[]): SmallFit | null {
  const rank = ({ over, mostV, mostShortA }: SmallFit) => {
    if (over !== null) return 2;
    return mostV === null || mostShortA === null ? 1 : 0;
  };
  const [first = null] = [...fits].sort(
    (a, b) => rank(b) - rank(a) || smallShare(b) - smallShare(a),
  );
  return first;
}

/** An AC line of small inverters, with the model under its panels and its phase. */
export interface WiredLine {
  readonly string: WiredString;
  readonly to: StringOnLine;
}

interface Fed {
  readonly read: { readonly boxes: readonly unknown[] };
  readonly wiring: Pick<StudioWiring, 'strings'>;
}
/** Whether nothing of a wiring gives power yet: no inverter, and no line of small ones. */
export const feedsNothing = ({ read, wiring }: Fed): boolean =>
  read.boxes.length === 0 && linesOf(wiring).length === 0;

/** The wiring where it feeds something; `null`: there is none yet, or no inverter is in it. */
export const feedingOf = <Wired extends Fed>(wired: Wired | null): Wired | null =>
  wired === null || feedsNothing(wired) ? null : wired;

/** The lines of small inverters of a wiring, in the order a person reads them. */
export const linesOf = ({ strings }: Pick<StudioWiring, 'strings'>): readonly WiredLine[] =>
  strings.flatMap((string) => (endsOnBox(string.to) ? [] : [{ string, to: string.to }]));

/** How many strings go to an inverter: a line of small ones is none. */
export const boxStringsOf = (wiring: Pick<StudioWiring, 'strings'>): number =>
  wiring.strings.length - linesOf(wiring).length;

/** The lines that stand beside inverters with strings: another share of the roof over those leaves them be. */
export const linesBeside = (
  wiring: Pick<StudioWiring, 'boxes' | 'strings'>,
): readonly WiredString[] =>
  wiring.boxes.length === 0 ? [] : linesOf(wiring).map(({ string }) => string);
