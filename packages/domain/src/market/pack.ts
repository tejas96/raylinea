import type { AddressPack } from '../address/pack';
import type { ChannelsPack } from '../channels/pack';
import type { CompanyPack } from '../company/pack';
import type { CountriesPack } from '../countries/pack';
import type { EnergyPack } from '../energy/pack';
import type { FormatPack } from '../format/pack';
import type { IdentityPack } from '../identity/pack';
import type { PaymentsPack } from '../payments/pack';
import type { PrivacyPack } from '../privacy/pack';
import type { TaxPack } from '../tax/pack';
import type { TermsPack } from '../terms/pack';
import type { MarketCode } from './code';
import type { PackSource } from './sources';
import type { PackVersion } from './version';

/**
 * The market pack, the versioned unit of market configuration. Every market fact the product
 * renders, computes with or enforces is a value on one of its keys; nothing else is a market fact,
 * and no module keeps one of its own. A key joins with the module that needs it.
 *
 * A pack is DATA, and it is INJECTED: a caller resolves the tenant's pack and passes it in.
 * There is no registry and no default here, because a module-level lookup is the
 * anti-pattern this package exists to prevent. Platform-authored, never tenant-edited;
 * the tenant's own values, its timezone above all, are substituted by the caller
 * and never written back.
 */
export interface MarketPack {
  readonly market: MarketCode;
  /** What an output computed from the pack pins. */
  readonly version: PackVersion;
  /** `pack.formats`: locale, format and display data. */
  readonly formats: FormatPack;
  /** `pack.tax`: the scheme, its strategy, its rates, its registrations and its place rule. */
  readonly tax: TaxPack;
  /** `pack.address`: the form, the printed lines and the regions. */
  readonly address: AddressPack;
  /** `pack.identity`: a company's other numbers, and what of a customer's papers may be kept. */
  readonly identity: IdentityPack;
  /** `pack.terms`: the names that differ from market to market. */
  readonly terms: TermsPack;
  /** `pack.channels`: how and when people may be reached, and where leads come from. */
  readonly channels: ChannelsPack;
  /** `pack.energy`: the connection to the grid, its companies, and how use is known. */
  readonly energy: EnergyPack;
  /** `pack.privacy`: what the company owes the people whose data it keeps. */
  readonly privacy: PrivacyPack;
  /** `pack.payments`: ways to pay, the pay code and the form for a bank account. */
  readonly payments: PaymentsPack;
  /** `pack.company`: how long records are kept, days to step back, the shape of an invoice number. */
  readonly company: CompanyPack;
  /** `pack.countries`: in the general pack, where a company in each country starts. */
  readonly countries: CountriesPack;
  /** Where each fact above was read, and which of them somebody still has to confirm. */
  readonly sources: readonly PackSource[];
}
