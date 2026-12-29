/**
 * What a record points AT — the kind half of the suite's ONE polymorphic pointer.
 * Every table naming a subject reads this union and declares no second one: the audit
 * entry that records the subject as it WAS, and the notification that deep-links to it.
 *
 * A readonly tuple, so contracts derives its `z.enum` and the migration mirrors the pgEnum from
 * this one list. The union GROWS with the slice that lands the row it names (Law 9) — a kind no
 * table holds yet is a pointer nothing can write.
 */
export const SUBJECT_KINDS = [
  'user_account',
  'tenant_membership',
  'invitation',
  'business_profile',
  'branding_settings',
  'proposal_template_settings',
  'timeline_template',
  'tranche_template',
  /** The tenant itself, for a setting that is a whole list rather than a row — its holidays. */
  'tenant',
  /** A tenant's own SKU; the platform item an override or a rate names; a release. */
  'tenant_catalog_item',
  'catalog_item',
  'catalog_release',
  /** One immutable set of a tenant's non-catalog rates. */
  'price_book_version',
  /** A company's catalog as a whole — what a supplier's price list is stored against. */
  'catalog',
  /** Support's audited grant on a company's limits or trial. */
  'entitlement_override',
  /** One fired notice of the dunning ladder or a trial nudge. */
  'dunning_event',
  /** One platform invoice — what its PDF's file row is stored against. */
  'subscription_invoice',
  /** A company's subscription row — what a cancel and a reactivation name. */
  'subscription',
  /** One credit note against a refunded invoice — its PDF's file row too. */
  'credit_note',
  /** A phone-identified person or organisation, the dedupe anchor. */
  'customer',
  /** One enquiry or deal moving the funnel. */
  'lead',
  /** One bulk import of leads from a file. */
  'lead_import',
  /** A won deal's delivery, from Won to handover. */
  'project',
  /** One part of a project's price, due at a stage. */
  'project_tranche',
  /** One entry of a project's payments ledger — a payment or its reversal. */
  'project_payment',
  /** How the company's customers pay it: its UPI ID and the name shown. */
  'collections_settings',
  /** One commercial document on a lead, from draft to its answer. */
  'proposal',
  /** One immutable generated version — what its PDF's file row is stored against. */
  'proposal_version',
  /** One named link to a deal, for one contact. */
  'customer_link',
  /** A company's saved cable, electrical or structure part. */
  'saved_part',
  /** One design of the studio — what its own picture's files are stored against. */
  'design',
  /** One picture of a design's own — what the lines our server reads from a CAD plan are kept against. */
  'design_picture',
  /** What a company saved of a thing it buys. */
  'bom_rate',
  /** An item a company gives every new design. */
  'bom_item',
  /** The losses of a year that a company gives every new design. */
  'energy_start',
  /** One paper of a design — what the rows of its files are stored against: its PDF, and of drawings the CAD file and each
   *  sheet's picture. Its Excel's is by the next kind. */
  'design_paper',
  'design_paper_excel',
] as const;
export type SubjectKind = (typeof SUBJECT_KINDS)[number];
