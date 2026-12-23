import { type CallingRulesPack, IN_CALLING_RULES } from '../calling/pack';
import { type CertificationSchemesPack, IN_CERTIFICATION_SCHEMES } from '../certification/pack';
import { type FormatPack, IN_FORMATS } from '../format/pack';
import { IN_PRICE_BOOK } from '../pricing/india';
import type { PriceBookPack } from '../pricing/pack';
import { IN_PAYMENT_RAILS, type PaymentRailsPack } from '../rails/pack';
import { IN_SUBSIDY, type SubsidyPack } from '../subsidy/pack';
import { IN_TAX, type TaxPack } from '../tax/pack';
import { IN_MARKET, type MarketCode } from './code';
import { type PackVersion, packVersion } from './version';

/**
 * The market pack, the versioned unit of market configuration. Every market fact
 * the product renders, computes with or enforces is a value on one of its eight keys;
 * nothing else is a market fact, and no module keeps one of its own.
 *
 * **The keys land one task at a time (Law 9).** Seven are here because their tasks built them;
 * `dataRights` is the one still owed, parked by the owner until the tenant base reaches
 * real-customer scale. It arrives as a property here, a folder beside `format/`, and its India
 * values on `IN_PACK`; `unauthoredKeys(IN_PACK)` names it until then. Until all eight are present
 * the pack is not launchable, and `launch.ts` says so rather than pretending — which is
 * the accepted consequence of parking it, not a defect to work around.
 *
 * A pack is DATA, and it is INJECTED: a caller resolves the tenant's pack and passes it in.
 * There is no registry and no default here, because a module-level lookup is the
 * anti-pattern this package exists to prevent. Platform-authored, never tenant-edited;
 * the tenant's own values, its timezone above all, are substituted by the caller
 * and never written back.
 *
 * No published date here. The "dated" belongs to the publication record, which the
 * storage slice adds when a pack can be published at all; an authored, unlaunched pack has no
 * such date, and inventing one would put a false fact on every output that pinned it.
 */
export interface MarketPack {
  readonly market: MarketCode;
  /** What every money- and engineering-bearing output pins. */
  readonly version: PackVersion;
  /** `pack.formats`: locale, format and display data. */
  readonly formats: FormatPack;
  /** `pack.tax`: the scheme, its strategy, registrations, place rule and statutory extras. */
  readonly tax: TaxPack;
  /** `pack.subsidy`: the incentive model, its eligibility, its schemes and its claim stage — possibly none. */
  readonly subsidy: SubsidyPack;
  /** `pack.calling-rules`: the communications ruleset, voice AND messaging, every item classified. */
  readonly callingRules: CallingRulesPack;
  /** `pack.payment-rails`: the mandate ladder, the collection vocabularies, the reference adapters. */
  readonly paymentRails: PaymentRailsPack;
  /** `pack.certification-schemes`: the schemes a market requires and its standards labels — possibly no schemes. */
  readonly certificationSchemes: CertificationSchemesPack;
  /** `pack.price-book`: what this market charges — authored, never converted. */
  readonly priceBook: PriceBookPack;
}

/**
 * India, the one authored pack at launch. Revision 1, and it stays 1 until the
 * pack is live: a revision number exists to stale the outputs that pinned it, and
 * nothing can pin an unlaunched pack. `market` and `formats.id` are the same constant on
 * purpose; the market's code is spelled once, in `code.ts`.
 */
export const IN_PACK: MarketPack = {
  market: IN_MARKET,
  version: packVersion(IN_MARKET, 1),
  formats: IN_FORMATS,
  tax: IN_TAX,
  subsidy: IN_SUBSIDY,
  callingRules: IN_CALLING_RULES,
  paymentRails: IN_PAYMENT_RAILS,
  certificationSchemes: IN_CERTIFICATION_SCHEMES,
  priceBook: IN_PRICE_BOOK,
};
