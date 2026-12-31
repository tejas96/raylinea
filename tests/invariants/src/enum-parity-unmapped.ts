const STUDIO_LEFT =
  'the design studio is its own app now; its tables stay until a release drops them ' +
  '(packages/db/src/schema/studio-words.ts)';

/**
 * pg enums that intentionally have NO contract counterpart yet, each with the reason.
 * A new pg enum that is neither mapped nor listed here FAILS — which forces a conscious
 * decision ("does this cross the wire?") instead of a silent omission.
 */
export const NO_CONTRACT_YET: Record<string, string> = {
  design_mount: STUDIO_LEFT,
  design_status: STUDIO_LEFT,
  design_picture_kind: STUDIO_LEFT,
  design_picture_state: STUDIO_LEFT,
  design_picture_refusal: STUDIO_LEFT,
  design_picture_file_role: STUDIO_LEFT,
  design_sign_kind: STUDIO_LEFT,
  design_sign_decision: STUDIO_LEFT,
  studio_helper: STUDIO_LEFT,
  number_entry: STUDIO_LEFT,
  storage_provider: "where a file's bytes live is server-internal; it never crosses the wire",
  usage_metric: 'billing module not started (full metric enum seeded from the start)',
  audit_actor_type: 'audit log is server-internal; never crosses the wire',
  phone_provider: 'telephony module not started',
  phone_number_type: 'telephony module not started',
  cli_series: 'telephony module not started',
  number_status: 'telephony module not started',
  phone_purpose: 'telephony module not started',
  mutation_result: 'offline sync module not started (Track E)',
  checkout_purpose:
    'what a hosted checkout page is for — a conversion or an upgrade’s charge — is server-internal; ' +
    'the page itself is all that crosses the wire',
  plan_change_status:
    'a scheduled plan change’s life is server-internal; the billing home sends only the change ' +
    'still scheduled',
  acceptance_challenge:
    'whether a challenge ran at Accept is the acceptance record’s own evidence, read by the company ' +
    'in words; the value never crosses the wire',
  tenant_counter_kind:
    'which number series a company counter keeps is server-internal; only the formatted number ' +
    '(PRJ-0042) crosses the wire',
};
