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
 * Small inverters under the panels (`T-M05-006`): which panels they work with, and the AC lines their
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

/** Whether a panel works on a small inverter: its power, its amps, and its volts on the coldest dawn. */
export function smallTakes(
  spec: SmallFacts,
  panel: PanelFacts,
  hold: PanelRow['hold'],
  air: Pick<WiringAir, 'coldC' | 'hotC'>,
  rules: WiringRules,
): boolean {
  const { watt, iscA } = panel;
  const volts = panelVoltsOf(panel, hold, air, rules);
  if (watt === null || iscA === null || volts === null) return false;
  return (
    watt >= (spec.minPanelW ?? 0) &&
    watt <= (spec.maxPanelW ?? Number.POSITIVE_INFINITY) &&
    volts.coldV <= (spec.maxDcV ?? Number.POSITIVE_INFINITY) &&
    iscA <= (spec.maxShortCircuitA ?? Number.POSITIVE_INFINITY)
  );
}

/** An AC line of small inverters, with the model under its panels and its phase. */
export interface WiredLine {
  readonly string: WiredString;
  readonly to: StringOnLine;
}

/** The lines of small inverters of a wiring, in the order a person reads them. */
export const linesOf = ({ strings }: Pick<StudioWiring, 'strings'>): readonly WiredLine[] =>
  strings.flatMap((string) => (endsOnBox(string.to) ? [] : [{ string, to: string.to }]));

/** The lines that stand beside inverters with strings: another share of the roof over those leaves them be. */
export const linesBeside = (
  wiring: Pick<StudioWiring, 'boxes' | 'strings'>,
): readonly WiredString[] =>
  wiring.boxes.length === 0 ? [] : linesOf(wiring).map(({ string }) => string);
