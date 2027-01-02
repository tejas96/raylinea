import { NO_COUNTRIES } from '../../countries/pack';
import { US_MARKET } from '../../market/code';
import type { MarketPack } from '../../market/pack';
import { packVersion } from '../../market/version';
import { US_ADDRESS } from './address';
import { US_CHANNELS } from './channels';
import { US_COMPANY } from './company';
import { US_ENERGY } from './energy';
import { US_FORMATS } from './formats';
import { US_IDENTITY } from './identity';
import { US_PAYMENTS } from './payments';
import { US_PRIVACY } from './privacy';
import { US_SOURCES } from './sources';
import { US_TAX } from './tax';
import { US_TERMS } from './terms';

export const US_PACK: MarketPack = {
  market: US_MARKET,
  version: packVersion(US_MARKET, 1),
  formats: US_FORMATS,
  tax: US_TAX,
  address: US_ADDRESS,
  identity: US_IDENTITY,
  terms: US_TERMS,
  channels: US_CHANNELS,
  energy: US_ENERGY,
  privacy: US_PRIVACY,
  payments: US_PAYMENTS,
  company: US_COMPANY,
  countries: NO_COUNTRIES,
  sources: US_SOURCES,
};
