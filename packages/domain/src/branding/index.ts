/**
 * Tenant branding for customer documents and link pages: the one hex shape,
 * the WCAG maths and its two floors, and the contrast re-verification that makes a palette
 * measurable rather than refusable.
 */

export type { Rgb } from '../format/hex-colour';
export {
  HEX_COLOUR,
  hexToRgb,
  isHexColour,
  normaliseHexColour,
  parseHexColour,
  toHexColour,
} from '../format/hex-colour';
export type {
  BrandingDraft,
  BrandingDraftWrite,
  BrandingEdit,
  BrandingSaved,
  LetterheadRefusal,
} from './branding-draft';
export {
  brandingChanged,
  brandingDraftOf,
  brandingEdit,
  brandingSendable,
  brandingStanding,
  brandingWriteOf,
  LETTERHEAD_LIMITS,
  letterheadFieldRefusal,
  letterheadLinesOf,
  letterheadLinesRefusal,
} from './branding-draft';
export type { BrandingPart, BrandingPreview } from './branding-page';
export { BRANDING_PARTS } from './branding-page';
export type { CompliantShades } from './compliant-shades';
export { compliantShades } from './compliant-shades';
export { contrastRatio, MARK_CONTRAST_FLOOR, TEXT_CONTRAST_FLOOR } from './contrast';
