/**
 * The soft-block contract — which capability groups work in which
 * billing phase. The product soft-blocks and never hard-blocks: no state stops a tenant reading,
 * exporting, opening a billing screen, or their own customer opening a link.
 *
 * This is the FLOOR, not the enforcement. Billing implements it as the billing-state gate on every
 * mutation and may add detail; the rule forbids it moving an `available` cell to a block. The
 * blocked-mutation experience — the typed error, the banner, the route to reactivate — is billing's,
 * and nothing here describes it.
 *
 * No data is ever deleted for non-payment. Deletion happens only through the data-rights erasure
 * workflow, so no clock and no state in this package may ever key on one.
 */

/**
 * The matrix's column axis — and it is NOT `BillingState`. Six state names produce
 * seven columns, because `past_due` behaves as two: first full function behind a banner, then
 * the metered features paused. `cancelled` is qualified too — it runs out its paid period
 * behaving as `active`, and only afterwards reads as its own column.
 *
 * Which phase a tenant is in RIGHT NOW is billing's to resolve, because it needs the tenant's clock
 * and their period end, and the rule puts every such comparison on the tenant's clock — which this
 * package deliberately does not hold. This authors what each phase may do; billing says which one
 * you are in.
 */
export const BILLING_PHASES = [
  'trialing',
  'active',
  'past_due_full_function',
  'past_due_metered_paused',
  'halted',
  'expired',
  'cancelled_post_period',
] as const;

export type BillingPhase = (typeof BILLING_PHASES)[number];

/**
 * The matrix's row axis — capability GROUPS, phrased as acts. Twelve rows: a
 * photo waiting on a device must never be forgotten, so the upload row is split rather than
 * carrying the carve-out as a footnote beside the matrix. `new_file_upload` is the ordinary
 * upload; `pending_field_photo_upload` is the carve-out, and it is `available` in every phase because a photograph already on a device is not
 * a new mutation from the UI.
 *
 * WHO inside the tenant may exercise a group is the role matrix's question and is untouched by billing
 * phase (`authz/`). This says whether the tenant may at all.
 */
export const BILLING_CAPABILITIES = [
  'read_and_search',
  'export',
  'customer_links',
  'billing_screens',
  'create_edit_records',
  'studio_design_edit',
  'sell_and_deliver',
  'new_file_upload',
  'pending_field_photo_upload',
  'voice_agent',
  'team_invites',
] as const;

export type BillingCapability = (typeof BILLING_CAPABILITIES)[number];

/**
 * One cell. Three values because the table has three marks, and `within_allowance` is a
 * real third: `✓*` is not a weaker `✓` — it is the capability working, bounded by the plan's or
 * trial's own allowance, which is book data resolved elsewhere. Collapsing it into `available`
 * would lose the only cell that says "this one costs per use".
 */
export type CapabilityStanding = 'available' | 'within_allowance' | 'paused';

const AVAILABLE: CapabilityStanding = 'available';
const WITHIN_ALLOWANCE: CapabilityStanding = 'within_allowance';
const PAUSED: CapabilityStanding = 'paused';

/**
 * The state capability matrix, product law, every cell written out.
 *
 * The nested `Record` is the mechanism and not decoration: an eighth phase or a thirteenth
 * capability fails to compile until every cell is stated. There is no default, because an
 * unstated cell is exactly how a block silently widens.
 *
 * The order is fixed, so an audit pairs the rows line for line; no ✓ becomes a block.
 */
export const STATE_CAPABILITY_MATRIX: Readonly<
  Record<BillingCapability, Readonly<Record<BillingPhase, CapabilityStanding>>>
> = {
  /* "Read everything, search, dashboards" — the first of the teeth. */
  read_and_search: {
    trialing: AVAILABLE,
    active: AVAILABLE,
    past_due_full_function: AVAILABLE,
    past_due_metered_paused: AVAILABLE,
    halted: AVAILABLE,
    expired: AVAILABLE,
    cancelled_post_period: AVAILABLE,
  },
  /* "Export: CSV, data export, existing proposal PDFs, invoices" — a tenant can always leave. */
  export: {
    trialing: AVAILABLE,
    active: AVAILABLE,
    past_due_full_function: AVAILABLE,
    past_due_metered_paused: AVAILABLE,
    halted: AVAILABLE,
    expired: AVAILABLE,
    cancelled_post_period: AVAILABLE,
  },
  /* "Customer links (view AND respond) + progress pages" — the tenant's customer is never
     punished for the tenant's billing state, and never sees a billing message at all. */
  customer_links: {
    trialing: AVAILABLE,
    active: AVAILABLE,
    past_due_full_function: AVAILABLE,
    past_due_metered_paused: AVAILABLE,
    halted: AVAILABLE,
    expired: AVAILABLE,
    cancelled_post_period: AVAILABLE,
  },
  /* "Billing screens; pay / upgrade / reactivate" — reactivation is always one payment away. */
  billing_screens: {
    trialing: AVAILABLE,
    active: AVAILABLE,
    past_due_full_function: AVAILABLE,
    past_due_metered_paused: AVAILABLE,
    halted: AVAILABLE,
    expired: AVAILABLE,
    cancelled_post_period: AVAILABLE,
  },
  /* "Create/edit leads, tasks, activities, surveys" — core selling runs the whole grace window. */
  create_edit_records: {
    trialing: AVAILABLE,
    active: AVAILABLE,
    past_due_full_function: AVAILABLE,
    past_due_metered_paused: AVAILABLE,
    halted: PAUSED,
    expired: PAUSED,
    cancelled_post_period: PAUSED,
  },
  /* "Studio: create/edit designs" — opening one read-only is `read_and_search`, always on. */
  studio_design_edit: {
    trialing: AVAILABLE,
    active: AVAILABLE,
    past_due_full_function: AVAILABLE,
    past_due_metered_paused: AVAILABLE,
    halted: PAUSED,
    expired: PAUSED,
    cancelled_post_period: PAUSED,
  },
  /* "Generate/send proposals; mark won/lost; project updates". */
  sell_and_deliver: {
    trialing: AVAILABLE,
    active: AVAILABLE,
    past_due_full_function: AVAILABLE,
    past_due_metered_paused: AVAILABLE,
    halted: PAUSED,
    expired: PAUSED,
    cancelled_post_period: PAUSED,
  },
  /* File and photo uploads — a NEW upload started from the UI. */
  new_file_upload: {
    trialing: AVAILABLE,
    active: AVAILABLE,
    past_due_full_function: AVAILABLE,
    past_due_metered_paused: AVAILABLE,
    halted: PAUSED,
    expired: PAUSED,
    cancelled_post_period: PAUSED,
  },
  /* A photograph already captured on a field device. The block is on new mutations
     from the UI, never on what the device is already holding. */
  pending_field_photo_upload: {
    trialing: AVAILABLE,
    active: AVAILABLE,
    past_due_full_function: AVAILABLE,
    past_due_metered_paused: AVAILABLE,
    halted: AVAILABLE,
    expired: AVAILABLE,
    cancelled_post_period: AVAILABLE,
  },
  /* "Voice agent (outbound + AI inbound)" — metered, so it pauses in `past_due`'s second phase. */
  voice_agent: {
    trialing: WITHIN_ALLOWANCE,
    active: WITHIN_ALLOWANCE,
    past_due_full_function: WITHIN_ALLOWANCE,
    past_due_metered_paused: PAUSED,
    halted: PAUSED,
    expired: PAUSED,
    cancelled_post_period: PAUSED,
  },

  /* "Team invites (OTP spend)" — absorbed cost, but real spend, so it pauses with the metered. */
  team_invites: {
    trialing: AVAILABLE,
    active: AVAILABLE,
    past_due_full_function: AVAILABLE,
    past_due_metered_paused: PAUSED,
    halted: PAUSED,
    expired: PAUSED,
    cancelled_post_period: PAUSED,
  },
};

/** How this capability group stands in this phase. The one read of the matrix. */
export function capabilityStanding(
  capability: BillingCapability,
  phase: BillingPhase,
): CapabilityStanding {
  return STATE_CAPABILITY_MATRIX[capability][phase];
}

/**
 * Whether a phase can pause this capability at all. False for the rows that are the
 * law's teeth, and it is DERIVED from the matrix rather than listed a second time: a list would
 * let the promise and the table disagree, which is the one failure this contract cannot have.
 */
export function isAlwaysOn(capability: BillingCapability): boolean {
  return BILLING_PHASES.every((phase) => capabilityStanding(capability, phase) === AVAILABLE);
}
