import type { FaultTone, WiringCheck } from '@raylinea/domain';
import type { FaultRow } from './wiring-parts-shown';

/** A check, and where a press on it leads this person: a part of the step, Site details, or nowhere. */
export interface CheckRow {
  /** Amber where the number is one to look at again; `null`: as it should be. */
  readonly tone: FaultTone | null;
  readonly check: WiringCheck;
  readonly leads: 'step' | 'site' | null;
}

/** The list of what is wrong, or of every number with it. */
export interface ChecksView {
  /** In `faults` the checks are only the air a person typed: it may be what made a string too long. */
  readonly kind: 'faults' | 'checks';
  readonly checks: readonly CheckRow[];
  readonly faults: readonly FaultRow[];
  /** So many inverters stand, so one alone is not numbered. */
  readonly count: number;
  /** The lines on the cables and what guards them are not in the list yet, or could not be worked out. */
  readonly waits: 'coming' | 'failed' | null;
}
