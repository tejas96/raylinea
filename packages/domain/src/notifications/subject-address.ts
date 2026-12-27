import { DOOR_SEGMENT } from '../shell/doors';
import { SETTINGS_SEGMENT } from '../shell/settings-rows';
import { designResultAddress } from '../studio/steps';
import type { SubjectKind } from '../subject/kinds';

/**
 * Where a notification's subject opens (a notification points at a real record), as an
 * address both apps read — the web's `/more/billing` and the phone's `raylinea://more/billing`.
 * A kind with no screen of its own yet answers `null`, and its tap only marks it read.
 * A record's own screen needs its id: without one it answers `null` too.
 *
 * A lead opens its Lead Detail even when it has since left the reader's scope: that read answers
 * 404, and the screen lands on the honest landing. A customer has no page of its
 * own — its records open through their leads.
 */
const SUBJECT_ADDRESS: Partial<Record<SubjectKind, (ref: string | undefined) => string | null>> = {
  /** A dunning or trial notice opens Billing, its one way out. */
  dunning_event: () => `more/${SETTINGS_SEGMENT.billing}`,
  /** A lead notice opens that lead. */
  lead: (ref) => (ref === undefined ? null : `leads/${ref}`),
  /**
   * An import's grouped notice opens that import where it stands — its report once run;
   * both apps read `job` off the address.
   */
  lead_import: (ref) => (ref === undefined ? null : `leads/import?job=${ref}`),
  /** A proposal notice — opened, accepted, declined — opens that proposal. */
  proposal: (ref) => (ref === undefined ? null : `${DOOR_SEGMENT.proposals}/${ref}`),
  /** A design notice — asked to sign, sent back — opens that design where its signs stand. */
  design: (ref) => (ref === undefined ? null : designResultAddress(ref)),
  /** A project notice opens that project — out of reach, it lands honestly. */
  project: (ref) => (ref === undefined ? null : `projects/${ref}`),
};

export function subjectAddressOf(kind: string | undefined, ref?: string): string | null {
  if (kind === undefined) return null;
  return SUBJECT_ADDRESS[kind as SubjectKind]?.(ref) ?? null;
}
