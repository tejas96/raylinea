import type { ProvenanceTier } from './qualified';

/**
 * What a document must say about itself (`F8.4`): the line that names its basis and the tiers its
 * figures may carry. The words are `@raylinea/i18n`'s; this decides which apply, once, for the
 * document, the customer link and every export. A projection's assumptions are `projection.ts`'s.
 */

/**
 * The two basis lines; a document carries at most one. `indicative-basis` is the line for a
 * document with no design; `remote-survey` is the for a design whose roof nobody measured on
 * site. The names are the design system's `Disclosure` kinds, so a document passes `basisLineOf`'s
 * answer straight to the component.
 */
export const BASIS_LINES = ['indicative-basis', 'remote-survey'] as const;
export type BasisLine = (typeof BASIS_LINES)[number];

/**
 * Every line whose words are ruled rather than a caller's, in document order: the basis first,
 * because it qualifies everything after it. The words are `@raylinea/i18n`'s.
 */
export const RULED_DISCLOSURES = [...BASIS_LINES, 'structure', 'staleness'] as const;
export type RuledDisclosure = (typeof RULED_DISCLOSURES)[number];

/** The two facts a document's basis is read from. */
export interface DocumentBasis {
  /** Whether a design stands behind the document — Path A, not Path B. */
  readonly designed: boolean;
  /** The tier the design's roof capture was stamped with; `null` where none was. */
  readonly roofTier: ProvenanceTier | null;
}

/**
 * The line a document carries, or `null` when its roof was measured on site. With no design the
 * figures come from size and location, so the indicative line says so whatever survey exists. A
 * design whose roof is not stamped `measured` — unstamped included — must not read as a site
 * survey.
 */
export function basisLineOf(basis: DocumentBasis): BasisLine | null {
  if (!basis.designed) return 'indicative-basis';
  return basis.roofTier === 'measured' ? null : 'remote-survey';
}

/**
 * Whether a figure's tier may stand on this document. With no design, only the heuristic
 * tiers: a `derived` or `measured` figure would borrow a modelled design's confidence. It answers
 * and never rewrites — weakening the tier would hide the builder's mistake and give a typed figure
 * `estimated` where the owner's ruling makes it `assumed`.
 */
export function tierFitsBasis(basis: DocumentBasis, tier: ProvenanceTier): boolean {
  return basis.designed || tier === 'estimated' || tier === 'assumed';
}
