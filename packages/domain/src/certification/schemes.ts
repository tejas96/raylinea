import type { ComponentCategory } from '../proposals/component-category';
import type { Certification, CertificationScheme, CertificationSchemesPack } from './pack';

/**
 * The reads of `pack.certification-schemes`: whether a market declares a scheme, what
 * a picker badges, whether an item holds one, and which required schemes a market never
 * declared.
 *
 * These are the only reads of the scheme set, which is what keeps a scheme name out of every
 * caller: onboarding renders the badges and proposals runs the gate, and neither spells `ALMM`.
 */

/**
 * The market's declaration for a scheme, or `null` where the market declares none — which IS
 * the open-set validation the rule asks for: a scheme the pack does not declare is not a scheme
 * in that market, and no closed enumeration decides it.
 */
export function certificationScheme(
  certification: CertificationSchemesPack,
  scheme: string,
): CertificationScheme | null {
  return certification.schemes.find((declared) => declared.scheme === scheme) ?? null;
}

/**
 * The schemes a picker badges, in the order the market declares them. A market
 * declaring none returns nothing, so the picker renders no badge chrome rather than an empty
 * row.
 */
export function badgedSchemes(certification: CertificationSchemesPack): readonly string[] {
  return certification.schemes.map((declared) => declared.scheme);
}

/**
 * Whether an item is certified under a scheme. Presence of the entry IS the claim, so an item
 * carrying none fails — the reading that lets a gate fail closed.
 */
export function holdsScheme(held: readonly Certification[], scheme: string): boolean {
  return held.some((certification) => certification.scheme === scheme);
}

/**
 * Scheme keys a pack rule requires that this market does not declare.
 *
 * Empty is the only correct answer for an authored pack. A rule naming an undeclared scheme
 * gates on nothing and passes every non-conforming component silently, which is the one outcome
 * the rule forbids — and renaming a scheme is exactly how a market pack would reach that state.
 * An open-set vocabulary cannot be tied by a type, so this read is what ties the two
 * keys, and `tests/certification/pack.test.ts` runs it over the authored pack.
 */
export function undeclaredSchemes(
  certification: CertificationSchemesPack,
  required: readonly string[],
): readonly string[] {
  return required.filter((scheme) => certificationScheme(certification, scheme) === null);
}

/** How a claim stands under a market: held, or the one way it is not. */
export type CertificationVerdict =
  | 'held'
  | 'undeclared'
  | 'reference_missing'
  | 'reference_unexpected';

/**
 * Whether one claim may be held under this market: the scheme must be one the
 * market declares, and the evidence must be the kind the scheme demands — a `list_reference`
 * scheme carries its reference, a `flag` scheme carries none. The platform publish and the own-SKU
 * create refuse anything else at the write, so a false claim never reaches a badge or M06's gate.
 */
export function certificationVerdict(
  certification: CertificationSchemesPack,
  claim: Certification,
): CertificationVerdict {
  const declared = certificationScheme(certification, claim.scheme);
  if (declared === null) return 'undeclared';
  if (declared.evidence === 'list_reference') {
    return claim.reference === null ? 'reference_missing' : 'held';
  }
  return claim.reference === null ? 'held' : 'reference_unexpected';
}

/**
 * Whether a scheme applies to a component category. A scheme the market never
 * declared binds nothing; one declared with no binding list binds every category, so a pack stored
 * before the list existed still checks every line.
 */
export function schemeBinds(
  certification: CertificationSchemesPack,
  scheme: string,
  category: ComponentCategory,
): boolean {
  const declared = certificationScheme(certification, scheme);
  if (declared === null) return false;
  return declared.binds === null || declared.binds.includes(category);
}
