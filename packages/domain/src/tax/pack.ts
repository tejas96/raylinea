import type { TaxRegistration } from '../commerce/effective-settings';
import type { PackLabel } from '../format/languages';
import { type BasisPoints, basisPoints } from '../money/basis-points';
import { type MinorUnits, minorUnits } from '../money/minor-units';

/**
 * `pack.tax` — the market's tax scheme as scheme-neutral structure. The
 * product stores and renders percentages, a components breakdown and tenant registrations; the
 * scheme's own words (`GST`, `CGST`, `IN_GST`, `998434`) appear only as VALUES here, never as a
 * field, a column or a line of copy anywhere else. `tax/breakdown.ts` is the maths that reads
 * this; billing reads it for the platform invoice, the studio, proposals and payments for the tenant's money path,
 * onboarding for registration capture, and `pack.data-rights` for the retention period.
 */

/**
 * How rates attach. `per_line_rate`: every catalog, proposal and invoice line carries
 * its own rate and the document breakdown is the sum of the lines. `document_level`: one rate on
 * the document's taxable total — vocabulary today, since no authored market declares it; its
 * maths lands with the first pack that does, because which rate a document carries is that
 * scheme's fact.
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
  /**
   * The scheme's own code for each administrative area (`formats.areas`): what a customer's region
   * is compared by against a supplier's registration place. Empty on a pack
   * stored before the table existed, where a customer's place is then unknown.
   */
  readonly placeByArea: readonly AreaPlace[];
}

/** One administrative area and the place the scheme knows it by — `IN-MH` is GST state `27`. */
export interface AreaPlace {
  readonly area: string;
  readonly place: string;
}

/**
 * The rates a company's own sale of a solar system carries where the proposal names no per-item
 * rate: the system as one supply, and a battery sold with it. A proposal built
 * without a design starts on these and its line keeps the rate it was priced at.
 */
export interface SystemSupplyRates {
  readonly system: BasisPoints;
  readonly battery: BasisPoints;
}

/** What a company buys for a job, by the tax it starts on. */
export const PURCHASE_KINDS = ['panels', 'inverters', 'other'] as const;
export type PurchaseKind = (typeof PURCHASE_KINDS)[number];

/**
 * The tax a purchase starts on in the BOM, until the company saves its own for the thing: a start value a
 * person may change, never advice.
 */
export type PurchaseRates = Readonly<Record<PurchaseKind, BasisPoints>>;

/** A tenant registration the scheme knows, and when the product asks for it. */
export interface TaxRegistrationType {
  /** The value a stored registration validates against — `IN_GST`. Text, never a closed enum. */
  readonly type: string;
  /**
   * RegExp source of a well-formed value; a malformed one is explained against it. Source
   * text rather than a RegExp, because a pack is data that will be stored.
   */
  readonly pattern: string;
  /** At conversion: a paying tenant needs it on its invoice, and not before. */
  readonly capturedAt: 'conversion';
  /**
   * The format in words, per language — what a refusal explains a malformed value against.
   * A pack label, because the product never names one market's tax id itself;
   * the example inside it is the scheme's own shape and stays untranslated.
   */
  readonly format: PackLabel;
  /**
   * Where the holder's place sits in a well-formed value — what the place-of-supply split reads.
   * `null`: a value names no place, so every holder sits at the supplier's.
   */
  readonly placeAt: RegistrationPlace | null;
  /**
   * What the scheme calls the registration — `GSTIN` — printed beside its value on an invoice.
   * `null` on a pack stored before it existed; the invoice then says "Tax registration".
   */
  readonly name: PackLabel | null;
}

/**
 * The platform as the supplier of record names itself on its invoices: its legal name
 * and its address, exactly as registered. One string each, never translated — a legal name is the
 * one the registry holds.
 */
export interface PlatformSupplier {
  readonly legalName: string;
  /** Lines joined by `\n`, as printed. */
  readonly address: string;
}

/** A run of characters inside a registration value: `start` from zero, `length` characters. */
export interface RegistrationPlace {
  readonly start: number;
  readonly length: number;
}

/** How the platform's own subscription sale is taxed in this market. */
export interface PlatformSaleTax {
  /** The scheme's service classification for the sale — `998434`, cloud/SaaS, in IN. */
  readonly serviceCode: string;
  readonly rateBasisPoints: BasisPoints;
}

/**
 * A scheme-tagged duty that attaches to invoices only past a threshold. Once
 * it binds it binds from then on; nothing before it is backfilled.
 */
export interface StatutoryExtra {
  /** The scheme-tagged key the invoice carries it under — `e_invoicing`. */
  readonly key: string;
  /** Binds once the platform's turnover in a financial year EXCEEDS this. At it, not yet. */
  readonly activatesWhenTurnoverExceeds: MinorUnits;
}

export interface TaxPack {
  /** The scheme's identifier — `GST`. A value, never a field name. */
  readonly scheme: string;
  readonly strategy: TaxStrategy;
  readonly registrationTypes: readonly TaxRegistrationType[];
  readonly placeOfSupply: PlaceOfSupplyRule;
  /** `null` on a pack stored before proposals: step 3 then has no rate to start from. */
  readonly systemSupplyRates: SystemSupplyRates | null;
  /** `null` on a pack stored before the BOM had rates: a purchase then starts on no tax. */
  readonly purchaseRates: PurchaseRates | null;
  readonly platformSale: PlatformSaleTax;
  /**
   * Whether the platform itself is supplier of record for subscription sales here — its
   * registration, its remittance, its liability — or a merchant of record sells for it.
   */
  readonly platformIsSupplierOfRecord: boolean;
  /**
   * The platform's own registration here, in force from the pack revision that publishes it;
   * `null` while it holds none. With none it collects no tax and its invoices are plain
   * (owner ruling 2026-10-30).
   */
  readonly platformRegistration: TaxRegistration | null;
  /** Who the platform is on its invoices; `null` on a pack stored before it existed. */
  readonly platformSupplier: PlatformSupplier | null;
  readonly statutoryExtras: readonly StatutoryExtra[];
  /** The month the statutory financial year opens: a threshold is validated at each close. */
  readonly fiscalYearStartMonth: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
  /**
   * Statutory retention of financial and tax records, in years — the erasure carve-out that
   * `pack.data-rights` honors.
   */
  readonly recordRetentionYears: number;
}

/**
 * India — GST. Every value is a fixed ruling.
 */
export const IN_TAX: TaxPack = {
  scheme: 'GST',
  /** Per-line GST, with the document-level breakdown summed from the lines. */
  strategy: 'per_line_rate',
  registrationTypes: [
    {
      type: 'IN_GST',
      /**
       * GSTIN: state code, PAN, entity number, `Z`, check character — 15 characters. The format
       * only; the check character is the registry's to verify, and the product says so.
       */
      pattern: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$',
      /** A B2B tenant needs it on the invoice for input tax credit. */
      capturedAt: 'conversion',
      format: {
        en: '15 characters · like 27ABCDE1234F1Z5',
        hi: '15 अक्षर · जैसे 27ABCDE1234F1Z5',
        mr: '15 अक्षरे · जसे 27ABCDE1234F1Z5',
      },
      /** The state code is the GSTIN's first two characters. */
      placeAt: { start: 0, length: 2 },
      /** The scheme's own name for it, the same in every language. */
      name: { en: 'GSTIN' },
    },
  ],
  /**
   * A place is the two-digit state code, the GSTIN's first two characters.
   * Intra-state: CGST and SGST in halves. Inter-state: IGST.
   */
  placeOfSupply: {
    samePlace: [
      { code: 'CGST', parts: 1 },
      { code: 'SGST', parts: 1 },
    ],
    differentPlace: [{ code: 'IGST', parts: 1 }],
    /** The GST state codes, by ISO 3166-2 area code. `IN-DH` is the merged territory's `26`. */
    placeByArea: [
      { area: 'IN-JK', place: '01' },
      { area: 'IN-HP', place: '02' },
      { area: 'IN-PB', place: '03' },
      { area: 'IN-CH', place: '04' },
      { area: 'IN-UK', place: '05' },
      { area: 'IN-HR', place: '06' },
      { area: 'IN-DL', place: '07' },
      { area: 'IN-RJ', place: '08' },
      { area: 'IN-UP', place: '09' },
      { area: 'IN-BR', place: '10' },
      { area: 'IN-SK', place: '11' },
      { area: 'IN-AR', place: '12' },
      { area: 'IN-NL', place: '13' },
      { area: 'IN-MN', place: '14' },
      { area: 'IN-MZ', place: '15' },
      { area: 'IN-TR', place: '16' },
      { area: 'IN-ML', place: '17' },
      { area: 'IN-AS', place: '18' },
      { area: 'IN-WB', place: '19' },
      { area: 'IN-JH', place: '20' },
      { area: 'IN-OD', place: '21' },
      { area: 'IN-CG', place: '22' },
      { area: 'IN-MP', place: '23' },
      { area: 'IN-GJ', place: '24' },
      { area: 'IN-DH', place: '26' },
      { area: 'IN-MH', place: '27' },
      { area: 'IN-KA', place: '29' },
      { area: 'IN-GA', place: '30' },
      { area: 'IN-LD', place: '31' },
      { area: 'IN-KL', place: '32' },
      { area: 'IN-TN', place: '33' },
      { area: 'IN-PY', place: '34' },
      { area: 'IN-AN', place: '35' },
      { area: 'IN-TS', place: '36' },
      { area: 'IN-AP', place: '37' },
      { area: 'IN-LA', place: '38' },
    ],
  },
  /**
   * The worked case — ₹15,575 of tax on ₹1,75,000 — is 8.9 %: a solar system sold as one
   * supply, 70 % goods at 5 % and 30 % services at 18 %. A battery sold with it carries 18 %.
   */
  systemSupplyRates: { system: basisPoints(890), battery: basisPoints(1800) },
  /**
   * Solar panels and inverters for solar at 5 %, all else at 18 %. An inverter's rate is read in two ways,
   * so the BOM says "ask your tax person" beside it.
   */
  purchaseRates: {
    panels: basisPoints(500),
    inverters: basisPoints(500),
    other: basisPoints(1800),
  },
  /** SAC 998434, cloud/SaaS, at 18%; book prices are ex-tax. */
  platformSale: { serviceCode: '998434', rateBasisPoints: basisPoints(1800) },
  /** Our GSTIN, our remittance, our liability; the gateway is a gateway. */
  platformIsSupplierOfRecord: true,
  /** No GSTIN yet: the platform registers once its turnover needs it. */
  platformRegistration: null,
  /** The platform's legal name and address as registered (owner, 2026-10-31). */
  platformSupplier: {
    legalName: 'Tejas Patil',
    address:
      'Swapnanagari, Government Colony\nSangli, Vishrambag\nSangli Miraj Kupwad, Maharashtra 416415',
  },
  statutoryExtras: [
    /** E-invoicing (IRN) binds once turnover exceeds ₹5 crore: 5,00,00,000.00 in paise. */
    { key: 'e_invoicing', activatesWhenTurnoverExceeds: minorUnits(50_000_000_000) },
  ],
  /** The Indian financial year opens 1 April. */
  fiscalYearStartMonth: 4,
  /** GST records are kept 6+ years; `pack.data-rights` reads this as its carve-out. */
  recordRetentionYears: 6,
};
