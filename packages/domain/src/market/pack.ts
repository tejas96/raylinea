import { type FormatPack, IN_FORMATS } from '../format/pack';
import { IN_MESSAGING, type MessagingPack } from '../messaging/pack';
import { IN_TAX, type TaxPack } from '../tax/pack';
import { IN_MARKET, type MarketCode } from './code';
import { type PackVersion, packVersion } from './version';

/**
 * The market pack, the versioned unit of market configuration. Every market fact the product
 * renders, computes with or enforces is a value on one of its keys; nothing else is a market fact,
 * and no module keeps one of its own. A key joins with the module that needs it (Law 9).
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
  /** `pack.tax`: the scheme, its strategy, its registrations and its place rule. */
  readonly tax: TaxPack;
  /** `pack.messaging`: the platform's messages to a phone, and the registration they need. */
  readonly messaging: MessagingPack;
}

/**
 * India, the one authored pack today. `market` and `formats.id` are the same constant on
 * purpose; the market's code is spelled once, in `code.ts`.
 */
export const IN_PACK: MarketPack = {
  market: IN_MARKET,
  version: packVersion(IN_MARKET, 1),
  formats: IN_FORMATS,
  tax: IN_TAX,
  messaging: IN_MESSAGING,
};
