/**
 * `pack.certification-schemes` and the rules that read it: whether a market
 * declares a scheme, what a picker badges, whether an item holds one, and which required
 * schemes a market never declared. The India instance is `IN_CERTIFICATION_SCHEMES`.
 *
 * The catalog item is onboarding's and the Generate-time gate is proposals'; neither is here. This
 * package supplies the market facts both of them run on.
 */
export type {
  Certification,
  CertificationEvidence,
  CertificationScheme,
  CertificationSchemesPack,
  StandardsLabels,
} from './pack';
export { CERTIFICATION_EVIDENCE, IN_CERTIFICATION_SCHEMES } from './pack';
export { badgedSchemesOf, declaredSchemesOf } from './pack-schema';
export type { CertificationVerdict } from './schemes';
export {
  badgedSchemes,
  certificationScheme,
  certificationVerdict,
  holdsScheme,
  schemeBinds,
  undeclaredSchemes,
} from './schemes';
