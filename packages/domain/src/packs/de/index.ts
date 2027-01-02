import { NO_COUNTRIES } from '../../countries/pack';
import { DE_MARKET } from '../../market/code';
import type { MarketPack } from '../../market/pack';
import { packVersion } from '../../market/version';
import { DE_ADDRESS } from './address';
import { DE_CHANNELS } from './channels';
import { DE_COMPANY } from './company';
import { DE_ENERGY } from './energy';
import { DE_FORMATS } from './formats';
import { DE_IDENTITY } from './identity';
import { DE_PAYMENTS } from './payments';
import { DE_PRIVACY } from './privacy';
import { DE_SOURCES } from './sources';
import { DE_TAX } from './tax';
import { DE_TERMS } from './terms';

export const DE_PACK: MarketPack = {
  market: DE_MARKET,
  version: packVersion(DE_MARKET, 1),
  formats: DE_FORMATS,
  tax: DE_TAX,
  address: DE_ADDRESS,
  identity: DE_IDENTITY,
  terms: DE_TERMS,
  channels: DE_CHANNELS,
  energy: DE_ENERGY,
  privacy: DE_PRIVACY,
  payments: DE_PAYMENTS,
  company: DE_COMPANY,
  countries: NO_COUNTRIES,
  sources: DE_SOURCES,
};
