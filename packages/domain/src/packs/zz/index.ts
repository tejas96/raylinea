import { NO_COMPANY_RULES } from '../../company/pack';
import { NO_ENERGY } from '../../energy/pack';
import { GENERAL_MARKET } from '../../market/code';
import type { MarketPack } from '../../market/pack';
import { packVersion } from '../../market/version';
import { NO_PRIVACY } from '../../privacy/pack';
import { ZZ_ADDRESS } from './address';
import { ZZ_CHANNELS } from './channels';
import { ZZ_COUNTRIES } from './countries';
import { ZZ_FORMATS } from './formats';
import { ZZ_IDENTITY } from './identity';
import { ZZ_PAYMENTS } from './payments';
import { ZZ_SOURCES } from './sources';
import { ZZ_TAX } from './tax';

/**
 * The general pack: any country that has none of its own. It says nothing about a law, so what depends on
 * one is absent here (an empty list, `null`, a term that is missing), and never zero. What the company
 * chose itself is laid over it by `companyPack`.
 */
export const ZZ_PACK: MarketPack = {
  market: GENERAL_MARKET,
  version: packVersion(GENERAL_MARKET, 1),
  formats: ZZ_FORMATS,
  tax: ZZ_TAX,
  address: ZZ_ADDRESS,
  identity: ZZ_IDENTITY,
  terms: {},
  channels: ZZ_CHANNELS,
  energy: NO_ENERGY,
  privacy: NO_PRIVACY,
  payments: ZZ_PAYMENTS,
  company: { ...NO_COMPANY_RULES, mayChooseMoneyYear: true },
  countries: ZZ_COUNTRIES,
  sources: ZZ_SOURCES,
};
