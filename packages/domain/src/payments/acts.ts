import type { CalendarDate } from '../format/holidays';
import type { PaymentEntryKind, PaymentRefusal, TrancheState } from './vocabulary';

/**
 * The three money acts a person takes and when each is refused. A refusal is
 * a word the screen turns into a sentence; `null` lets the act through.
 */

function hasReason(reason: string): boolean {
  return reason.trim() !== '';
}

/** Recording a payment. The amount's own check is the server's. */
export interface PaymentToRecord {
  readonly state: TrancheState;
  readonly modeKnown: boolean;
  readonly receivedOn: CalendarDate;
  readonly today: CalendarDate;
  /** Another payment that stands already carries this reference. */
  readonly referenceUsed: boolean;
}

export function refusalToRecord(payment: PaymentToRecord): PaymentRefusal | null {
  if (payment.state === 'waived') return 'tranche_waived';
  if (!payment.modeKnown) return 'mode_unknown';
  if (payment.receivedOn > payment.today) return 'date_in_future';
  if (payment.referenceUsed) return 'reference_used';
  return null;
}

/** Reversing an entry: a payment, once, with a reason. */
export interface EntryToReverse {
  readonly kind: PaymentEntryKind;
  readonly reversed: boolean;
  readonly reason: string;
}

export function refusalToReverse(entry: EntryToReverse): PaymentRefusal | null {
  if (entry.kind !== 'payment') return 'not_a_payment';
  if (entry.reversed) return 'already_reversed';
  if (!hasReason(entry.reason)) return 'reason_needed';
  return null;
}

/** Waiving a part: terminal, with a reason, and only while something is still owed. */
export function refusalToWaive(state: TrancheState, reason: string): PaymentRefusal | null {
  if (state === 'waived') return 'tranche_waived';
  if (state === 'received') return 'tranche_received';
  if (!hasReason(reason)) return 'reason_needed';
  return null;
}

/** How a typed amount stands against what the part still owes. */
export type AmountAgainstLeft = 'matches' | 'less' | 'more';

/**
 * What the record sheet says while the amount is typed: it matches what is left, falls
 * short, or runs over — compared in minor units, so a paisa is never lost to a float. Nothing to
 * say while nothing positive is typed. A comparison, never a figure: the server works out how the
 * part stands after the save.
 */
export function amountAgainstLeft(
  typed: number | null,
  left: string,
  digits: number,
): AmountAgainstLeft | null {
  if (typed === null || typed <= 0) return null;
  const scale = 10 ** digits;
  const typedMinor = Math.round(typed * scale);
  const leftMinor = Math.round(Number(left) * scale);
  if (typedMinor === leftMinor) return 'matches';
  return typedMinor < leftMinor ? 'less' : 'more';
}
