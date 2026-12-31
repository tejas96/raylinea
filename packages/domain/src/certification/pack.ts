import type { ComponentCategory } from '../proposals/component-category';

/**
 * `pack.certification-schemes` — which certification schemes a market requires, and the
 * engineering-standards labels its documents carry. Two structures in one
 * key, in the rows' own order: (a) the schemes a catalog item is certified under and a picker
 * badges; (b) the standards names printed on electrical documents and drawing sheets.
 *
 * This is DATA. Every market's own word here (`ALMM`, `DCR`, `IS/IEC`) is a VALUE, never a
 * field name — so no module names a scheme and no module names a standards body. A
 * scheme name belongs to a statutory body, which puts it in the never-translated set beside
 * operator names and `taxIdLabel`: the key a market declares IS the text a badge
 * shows, spelled once here and nowhere else.
 *
 * The scheme set may be EMPTY, and an empty set is authored rather than missing: it means no
 * badges and no scheme gates in that market, never an error.
 *
 * The catalog item that carries certifications is onboarding's and the Generate-time gate
 * that fails a non-conforming one is proposals'. This key declares what they read.
 */

/**
 * What a catalog item carries as proof under one scheme. India needs both kinds: an
 * ALMM entry is a reference into the MNRE list, a DCR entry is a flag. The market declaring a
 * scheme says which, so onboarding's item form collects the right evidence without knowing the
 * market.
 */
export const CERTIFICATION_EVIDENCE = ['flag', 'list_reference'] as const;

export type CertificationEvidence = (typeof CERTIFICATION_EVIDENCE)[number];

/**
 * One scheme a market requires. The market's own value, validated as an open set
 * — never a closed enumeration baked into the product.
 */
export interface CertificationScheme {
  /** The scheme's own name — `ALMM`. A value, and the text a badge shows. */
  readonly scheme: string;
  readonly evidence: CertificationEvidence;
  /**
   * The component categories the scheme applies to: a gate checks only the
   * lines of these categories against it. `null` on a pack stored before the fact existed, which
   * reads as every category — the gate then fails closed rather than passing a line unchecked.
   */
  readonly binds: readonly ComponentCategory[] | null;
}

/**
 * What one catalog item claims under one scheme — the scheme-keyed certification the rule puts
 * on an item specification.
 *
 * HOLDING an entry IS the compliance claim. An uncertified item carries none, so a gate reading
 * these fails closed rather than passing an item whose evidence nobody recorded — the silent
 * pass the rule forbids.
 */
export interface Certification {
  /** A scheme the market declares. `certificationScheme` is what validates it. */
  readonly scheme: string;
  /**
   * The evidence a `list_reference` scheme demands — the MNRE ALMM list entry. `null` on a
   * `flag` scheme, whose entry is the claim itself.
   */
  readonly reference: string | null;
}

/**
 * The standards names printed on electrical documents, drawing sheets and design ladders.
 * LABELS only: the ladders themselves are engineering rules data, and
 * the Edit-ratings form reads the family as its grid-and-standards value.
 */
export interface StandardsLabels {
  /** Named on every electrical document this market produces. */
  readonly family: string;
  /** Named in addition, on the drawings whose content demands it: the 3D studio, an app of its own, decides which. */
  readonly additional: readonly string[];
}

export interface CertificationSchemesPack {
  /** The schemes this market requires. Empty means no badges and no scheme gates. */
  readonly schemes: readonly CertificationScheme[];
  /** What this market's documents name. Every market prints a family. */
  readonly standards: StandardsLabels;
}

/**
 * India. Every value is a fixed ruling.
 */
export const IN_CERTIFICATION_SCHEMES: CertificationSchemesPack = {
  /**
   * The two schemes, and their evidence kinds are not interchangeable: an ALMM entry
   * references the MNRE list, while DCR is the flag the subsidy path gates on.
   */
  schemes: [
    /** ALMM is MNRE's list of PV modules and their makers, so it binds the panels. */
    { scheme: 'ALMM', evidence: 'list_reference', binds: ['panel'] },
    /** DCR is a rule on where a module's cells are made: the panels alone (owner ruling 2026-11-13). */
    { scheme: 'DCR', evidence: 'flag', binds: ['panel'] },
  ],
  /**
   * The IS/IEC family on every electrical document, with CEA named on the drawings
   * that demand it. Authored as labels and never as a ladder: which CEA requirement a given
   * drawing carries is engineering rules data, held by the 3D studio.
   */
  standards: { family: 'IS/IEC', additional: ['CEA'] },
};
