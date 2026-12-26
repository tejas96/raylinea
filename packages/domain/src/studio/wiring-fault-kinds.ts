import type { FactPath } from './wiring';
import type { BoxId, CableName } from './wiring-ids';
import type { NoPlace } from './wiring-place-read';
import { type ShortOver, type StringFault, stringHolds } from './wiring-string-reads';

/**
 * What can be wrong with a wiring, the worst first. A red one holds *Next*: it breaks
 * something, or it cannot be. An amber one only warns.
 */

export type FaultTone = 'red' | 'amber';

/** What is wrong with a battery, the worst first. All but the last hold *Next*. */
export const BATTERY_FAULTS = [
  /** Its wall or its roof is gone. */
  'gone',
  /** Something stands over it, or it cannot stand there. */
  'blocked',
  /** It does not work with this inverter. */
  'no_fit',
  /** Made for inside, and it stands in the rain. */
  'indoors',
  'in_sun',
] as const;
export type BatteryFault = (typeof BATTERY_FAULTS)[number];

/** A fault with the numbers its line says; a string or an inverter is named by its place in the list, from 1. */
export type WiringFault =
  | {
      readonly kind: 'string';
      readonly string: number;
      readonly fault: StringFault;
      readonly panels: number;
      readonly volts: { readonly coldV: number; readonly hotV: number } | null;
      readonly short: ShortOver | null;
    }
  /** Its wall or its roof is gone. */
  | { readonly kind: 'gone'; readonly box: number; readonly from: 'wall' | 'roof' }
  /** The wall or the roof of the meter is gone, or of the main electrical panel where solar joins. */
  | {
      readonly kind: 'meter_gone';
      readonly of: 'meter' | 'joins';
      readonly from: 'wall' | 'roof';
    }
  /** Something stands over it, or it cannot stand there any more. */
  | { readonly kind: 'blocked'; readonly box: number; readonly why: NoPlace | 'walkway' }
  /** Made for inside, and it stands in the rain. */
  | { readonly kind: 'indoors'; readonly box: number }
  /** By what it joins: an inverter, from 1, or `null` on the AC side. */
  | {
      readonly kind: 'battery';
      readonly on: number | null;
      readonly joins: BoxId | 'ac';
      readonly fault: BatteryFault;
    }
  /** The site has no meter and no battery: nothing holds the house up at night. */
  | { readonly kind: 'no_battery' }
  /** No meter, and the panels fill the batteries in less than an hour of full sun: the rest is lost. */
  | { readonly kind: 'small_battery'; readonly panelKw: number; readonly kwh: number }
  /** More panel kW than its datasheet allows. */
  | {
      readonly kind: 'over_panels';
      readonly box: number;
      readonly panelKw: number;
      readonly mostKw: number;
    }
  /** Three phases on a meter that has one; or one phase where the site is too big for it. */
  | { readonly kind: 'three_phase'; readonly box: number }
  | { readonly kind: 'one_phase'; readonly box: number; readonly underKw: number }
  | { readonly kind: 'other_volts'; readonly box: number; readonly volts: number }
  /** A cable that cannot carry its fuse or its breaker, or that loses too much. */
  | { readonly kind: 'thin_cable'; readonly cable: CableName; readonly string: number | null }
  | {
      readonly kind: 'loses';
      readonly cable: CableName;
      readonly string: number | null;
      readonly lossPercent: number;
      /** It is the thickest cable there is: only a shorter way loses less. */
      readonly thickest: boolean;
    }
  /** No way leads from a string to its inverter; `null`: from an inverter to the meter. */
  | { readonly kind: 'no_way'; readonly string: number | null }
  | { readonly kind: 'free'; readonly panels: number }
  | { readonly kind: 'cold_guess'; readonly coldC: number; readonly km: number | null }
  | { readonly kind: 'in_sun'; readonly box: number; readonly hours: number }
  | { readonly kind: 'way_out' | 'empty'; readonly box: number }
  /** Less than `underM` before it is free for a person to pass. */
  | { readonly kind: 'walk'; readonly box: number; readonly underM: number }
  | { readonly kind: 'full' | 'big' | 'too_big'; readonly box: number; readonly percent: number }
  /** Some of its panels stand in shade for much of the day, and all of it gives less. */
  | {
      readonly kind: 'shaded';
      readonly string: number;
      readonly panels: number;
      readonly lessPercent: number;
    }
  /** A number of its datasheet is missing, and one is guessed. */
  | {
      readonly kind: 'guessed';
      readonly box: number;
      readonly amps: number;
      readonly limit: FactPath;
    }
  | { readonly kind: 'phase_gap'; readonly kw: number }
  /** More than a 1-phase meter takes. */
  | { readonly kind: 'one_phase_meter'; readonly kw: number; readonly underKw: number }
  | { readonly kind: 'over_load'; readonly kw: number; readonly loadKw: number }
  /** Each panel needs a part here that shuts it off. */
  | { readonly kind: 'shut_off' }
  /** Past what the street's line takes: an engineer groups them by transformer. */
  | { readonly kind: 'transformer'; readonly mostKw: number };

export type FaultKind = WiringFault['kind'];

/** Every kind, the worst first: the list and the bar go by it. */
export const FAULT_KINDS: readonly FaultKind[] = [
  'gone',
  'meter_gone',
  'string',
  'blocked',
  'battery',
  'no_battery',
  'indoors',
  'three_phase',
  'one_phase',
  'other_volts',
  'over_panels',
  'thin_cable',
  'no_way',
  'free',
  'one_phase_meter',
  'over_load',
  'small_battery',
  'empty',
  'full',
  'cold_guess',
  'too_big',
  'big',
  'guessed',
  'shaded',
  'loses',
  'way_out',
  'in_sun',
  'walk',
  'phase_gap',
  'shut_off',
  'transformer',
];
const REDS: ReadonlySet<FaultKind> = new Set(FAULT_KINDS.slice(0, FAULT_KINDS.indexOf('free')));

export const faultTone = (fault: WiringFault): FaultTone => {
  if (fault.kind === 'string') return stringHolds(fault.fault) ? 'red' : 'amber';
  if (fault.kind === 'battery') return fault.fault === 'in_sun' ? 'amber' : 'red';
  return REDS.has(fault.kind) ? 'red' : 'amber';
};
