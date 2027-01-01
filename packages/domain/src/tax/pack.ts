import type { PackLabel } from '../format/languages';

/**
 * `pack.tax` — the market's tax scheme as scheme-neutral structure. The scheme's own words (`GST`,
 * `CGST`, `IN_GST`) appear only as VALUES here, never as a field, a column or a line of copy
 * anywhere else.
 */

/**
 * How rates attach. `per_line_rate`: every line carries its own rate and the document's tax is the
 * sum of the lines. `document_level`: one rate on the document's taxable total.
 */
export const TAX_STRATEGIES = ['per_line_rate', 'document_level'] as const;
export type TaxStrategy = (typeof TAX_STRATEGIES)[number];

/** One component of the tax a line carries, and the part of the line's rate it takes. */
export interface TaxComponentShare {
  /** The scheme's own code — `CGST`. Printed as is: a statutory name is never translated. */
  readonly code: string;
  /** Parts of the rate, out of the sum of parts in its list. CGST and SGST take 1 each of 2. */
  readonly parts: number;
}

/**
 * Where the scheme splits tax by place: the components a line carries when the
 * supplier and the recipient sit in the same place, and when they do not. A scheme that never
 * splits declares the same single component on both sides.
 */
export interface PlaceOfSupplyRule {
  readonly samePlace: readonly TaxComponentShare[];
  readonly differentPlace: readonly TaxComponentShare[];
}

/** A company's registration the scheme knows. */
export interface TaxRegistrationType {
  /** The value a stored registration validates against — `IN_GST`. Text, never a closed enum. */
  readonly type: string;
  /** What the scheme calls the registration — `GSTIN` — printed beside its value. */
  readonly name: PackLabel;
  /**
   * RegExp source of a well-formed value; a malformed one is explained against it. Source
   * text rather than a RegExp, because a pack is stored data.
   */
  readonly pattern: string;
  /**
   * The format in words, per language — what a refusal explains a malformed value against. The
   * example inside it is the scheme's own shape and stays untranslated.
   */
  readonly format: PackLabel;
}

export interface TaxPack {
  /** The scheme's identifier — `GST`. A value, never a field name. */
  readonly scheme: string;
  readonly strategy: TaxStrategy;
  readonly registrationTypes: readonly TaxRegistrationType[];
  readonly placeOfSupply: PlaceOfSupplyRule;
  /** The month the statutory financial year opens. */
  readonly fiscalYearStartMonth: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
}

/** India — GST. */
export const IN_TAX: TaxPack = {
  scheme: 'GST',
  strategy: 'per_line_rate',
  registrationTypes: [
    {
      type: 'IN_GST',
      /** The scheme's own name for it, the same in every language. */
      name: { en: 'GSTIN' },
      /**
       * GSTIN: state code, PAN, entity number, `Z`, check character — 15 characters. The format
       * only; the check character is the registry's to verify.
       */
      pattern: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$',
      format: {
        en: '15 characters · like 27ABCDE1234F1Z5',
        hi: '15 अक्षर · जैसे 27ABCDE1234F1Z5',
        mr: '15 अक्षरे · जसे 27ABCDE1234F1Z5',
      },
    },
  ],
  /** Intra-state: CGST and SGST in halves. Inter-state: IGST. */
  placeOfSupply: {
    samePlace: [
      { code: 'CGST', parts: 1 },
      { code: 'SGST', parts: 1 },
    ],
    differentPlace: [{ code: 'IGST', parts: 1 }],
  },
  /** The Indian financial year opens 1 April. */
  fiscalYearStartMonth: 4,
};
