/**
 * The sections a proposal document carries: the builder's content steps,
 * in document order. Company and client identity are not sections — a document
 * always says who it is from and for.
 */
export const PROPOSAL_SECTIONS = [
  'achievements',
  'system',
  'performance',
  'financials',
  'timeline',
  'payment_terms',
  'components',
  'terms',
  'bank_details',
  // No step of the builder is of it: a design brings it.
  'shade',
] as const;
export type ProposalSection = (typeof PROPOSAL_SECTIONS)[number];

/** Whether a section read is one this build knows; a later release may add one. */
export function isProposalSection(section: string): section is ProposalSection {
  return PROPOSAL_SECTIONS.some((known) => known === section);
}

/**
 * Terms print on every proposal — whether they print is not a setting (decision 4).
 * Every other section is the tenant's choice.
 */
export const SECTION_FLOOR: readonly ProposalSection[] = ['terms'];

export function isSectionFloor(section: ProposalSection): boolean {
  return SECTION_FLOOR.includes(section);
}

/**
 * The set a tenant chose, made whole: the floor is always in, the order is the document's, and a
 * section named twice counts once. The save and the effective read both pass through here.
 */
export function sectionsIncluded(chosen: readonly ProposalSection[]): readonly ProposalSection[] {
  return PROPOSAL_SECTIONS.filter((section) => chosen.includes(section) || isSectionFloor(section));
}

/** Every section, by default: a first proposal is complete, never sparse. */
export const DEFAULT_SECTIONS_INCLUDED: readonly ProposalSection[] = PROPOSAL_SECTIONS;

/**
 * The cover's achievements block: what the tenant says about itself, and three counts
 * the cover prints with their units added. Each is the tenant's own declaration, absent by
 * default: a cover with no achievements shows identity alone, never a sample figure. Only the kW
 * figure carries a tier, `estimated · declared by you`; the two counts carry none.
 */
export interface ProposalCover {
  /** The tenant's own words about itself — one value, shown as written. */
  readonly aboutCompany: string | null;
  readonly totalCapacityInstalledKw: number | null;
  readonly happyCustomers: number | null;
  readonly citiesServed: number | null;
}
