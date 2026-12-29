import type { SupplyRules } from '../format/wiring-facts';
import type { StudioWiring } from './wiring';
import type { BoxFacts } from './wiring-lengths';
import { onMeter } from './wiring-phases';

/**
 * Whether an inverter may join the site's supply: its phases, its volts, and how big a
 * 1-phase one may be on a 3-phase meter.
 */

/** Why an inverter may not join this supply. */
export type SupplyRefusal =
  /** It gives 3 phases, the meter has 1. */
  | 'three_phase'
  /** It gives 1 phase, and the site is too big for that on a 3-phase meter. */
  | 'one_phase'
  /** Its AC volts are not the supply's: it needs a transformer of its own. */
  | 'other_volts';

export interface SiteSupply {
  readonly phases: 1 | 3;
  /** The panels' kW of the whole site. */
  readonly kw: number;
}

/** Volts as near as this to the supply's are the same supply: 380, 400 and 415 V name one. */
const SAME_VOLTS = 0.1;

export function supplyRefuses(
  { phases, acV }: Pick<BoxFacts, 'phases' | 'acV'>,
  site: SiteSupply,
  { shapes, onePhaseBoxesUnderKw }: SupplyRules,
): SupplyRefusal | null {
  if (phases === 3 && site.phases === 1) return 'three_phase';
  if (phases === 1 && site.phases === 3) {
    if (onePhaseBoxesUnderKw !== null && site.kw >= onePhaseBoxesUnderKw) return 'one_phase';
  }
  const known = shapes.filter((shape) => shape.phases === (phases ?? site.phases));
  const same = (volts: number) => Math.abs((acV ?? volts) - volts) <= volts * SAME_VOLTS;
  return acV == null || known.length === 0 || known.some(({ volts }) => same(volts))
    ? null
    : 'other_volts';
}

/**
 * The phases a site is wired for while its meter is not known: 1 for a home so small that 1-phase
 * inverters may stand on any meter there, else 3.
 */
export const phasesOrGuess = (
  phases: 1 | 3 | null,
  kw: number,
  { onePhaseBoxesUnderKw }: SupplyRules,
): 1 | 3 => phases ?? (onePhaseBoxesUnderKw !== null && kw < onePhaseBoxesUnderKw ? 1 : 3);

/** A wiring as the meter of a site of `kw` makes it, else as the likely one does. */
export const onLikelyMeter = (
  wiring: StudioWiring,
  phases: 1 | 3 | null,
  kw: number,
  supply: SupplyRules,
): StudioWiring => onMeter(wiring, phasesOrGuess(phases, kw, supply));
