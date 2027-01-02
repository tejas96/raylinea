import { NO_COUNTRIES } from '../../countries/pack';
import { IN_MARKET } from '../../market/code';
import type { MarketPack } from '../../market/pack';
import { packVersion } from '../../market/version';
import { IN_ADDRESS } from './address';
import { IN_CHANNELS } from './channels';
import { IN_COMPANY } from './company';
import { IN_ENERGY } from './energy';
import { IN_FORMATS } from './formats';
import { IN_IDENTITY } from './identity';
import { IN_PAYMENTS } from './payments';
import { IN_PRIVACY } from './privacy';
import { IN_SOURCES } from './sources';
import { IN_TAX } from './tax';
import { IN_TERMS } from './terms';

export const IN_PACK: MarketPack = {
  market: IN_MARKET,
  version: packVersion(IN_MARKET, 1),
  formats: IN_FORMATS,
  tax: IN_TAX,
  address: IN_ADDRESS,
  identity: IN_IDENTITY,
  terms: IN_TERMS,
  channels: IN_CHANNELS,
  energy: IN_ENERGY,
  privacy: IN_PRIVACY,
  payments: IN_PAYMENTS,
  company: IN_COMPANY,
  countries: NO_COUNTRIES,
  sources: IN_SOURCES,
};
