/**
 * The append-only ledgers that EXIST, each named with its law. `tenancy-rls` asserts from the
 * catalog that no RLS-subject role holds UPDATE on any column, DELETE or TRUNCATE on them — a
 * privilege question that cannot be fooled by an unrelated error, where the older form ran an
 * `update` and accepted any exception. A table nobody built matches no catalog row and passes
 * silently, so a ledger joins this list in the change that lands it, and the list is
 * asserted non-empty.
 */
export const APPEND_ONLY_LEDGERS: Record<string, string> = {
  audit_log_entry: 'the tenant’s own record of what the product performed',
  catalog_rate_entry: 'a component’s dated rate ledger: a past output names the rate it used',
  catalog_release:
    'a labelled publish of the tenant’s catalog changes, pinned by designs and proposals',
  catalog_release_line: 'one changed item of a release, immutable with it',
  price_book_version:
    'one immutable set of non-catalog rates, pinned by designs and sent proposals',
  price_book_rate: 'one rate of a price-book version, immutable with it',
  subscription_state_history:
    'every state a subscription entered, when and why; only the admin path writes it',
  subscription_payment:
    'every charge the gateway collected, the entitlement truth; only the admin path writes it',
  invoice_line:
    'one line of an issued platform invoice, frozen with it; only the admin path writes it',
  invoice_line_tax:
    'one tax component of an issued invoice line, frozen with it; only the admin path writes it',
  entitlement_override:
    'support’s audited acts on a company’s limits and trial, never an edit; only the admin path ' +
    'writes it',
  usage_event:
    'one metered unit of work, the only usage counter there is; only the outbox step writes it, on ' +
    'the admin path',
  storage_gauge_snapshot:
    'a company’s stored bytes, read once a night; only the nightly step writes it',
  orchestration_outbox:
    'a handoff to Temporal, written in its change’s transaction; only the dispatcher marks it, on ' +
    'the admin path (infra/temporal/README.md §5)',
  activity:
    'the one timeline a customer and their leads show: nothing edits or deletes an entry, a ' +
    'correction is a new one, and a merge reads through the tombstone',
  lead_stage_transition:
    'every funnel and R9 move of a lead; a reopen is a new row, never a rewrite of the close',
  lead_assignment: 'every assignment of a lead with the assignee’s open count at that moment',
  project_stage_transition:
    'every move of a project, forward, back, undone or cancelled; days in stage and the customer ' +
    'link’s history read it',
  lead_file: 'a file added to a lead; a new file is a new row and the earlier one stays readable',
  project_payment:
    'every payment recorded on a project and every reversal of one; a mistake is reversed, never ' +
    'edited or deleted',
  tranche_request_share:
    'each tap that shared a part’s pay request — what stops a second person asking twice ' +
    '(ruling 2026-11-10)',
  proposal_version:
    'one generated version, frozen whole with its component and payment rows; a change makes a ' +
    'new version, never an edit of a sent one',
  proposal_share: 'each tap that marked a proposal shared — a tap, never a delivery',
  link_event:
    'what happened on a customer link: opened, a section viewed, an answer — the link, the moment ' +
    'and a device class, never a network address',
  acceptance_record:
    'the customer’s Accept with that one moment’s full attribution, written once per version',
  customer_question:
    'a question the customer asked on their link, their words untouched; the reply is a call',
  design_version:
    'a design as it was when a paper of it was made, or when it was signed or sent back: papers and signs point at it, so it never changes',
  design_sign:
    'who signed a design, sent it back or took a sign back; a change of mind is a new line, never an edit',
  design_sign_ask:
    'who asked whom to sign a design: it opens that one design for them, so it is never rewritten',
  design_stage:
    'what the drawings of a design are for, and the changes on the site that a person wrote: the newest line holds, so none is rewritten',
  design_version_house:
    'the pictures of the house, taken of one version of its design: a proposal that was sent names them',
  design_version_sun:
    'the sun on the panels of one version of a design, worked out with its pictures: a sent proposal prints it',
  design_version_drawings:
    'the sheets of one version of a design as they were drawn: a paper that was sent names them',
  design_version_view:
    'a picture of the 3D of one version of a design, as a device took it: a paper that was sent shows it',
  design_paper:
    'one paper of a design as it was made and sent, its files read from it and from the sheets it names; what ' +
    'changed is a new paper, never an edit',
  callback_request: 'a call the customer asked for — their timestamped consent to be called',
};
