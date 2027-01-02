import type { TaxPack } from '../../tax/pack';
import { ANY_NUMBER } from './identity';

const ONLY = [{ code: 'Tax', parts: 1 }];

/** No rate at all until the company gives its own: an invoice then has no line of tax, and not one of zero. */
export const ZZ_TAX: TaxPack = {
  scheme: 'Tax',
  strategy: 'per_line_rate',
  registrationTypes: [
    { ...ANY_NUMBER, type: 'ZZ_TAX_NUMBER', name: { en: 'Tax number' }, printedOn: 'head' },
  ],
  placeOfSupply: { samePlace: ONLY, differentPlace: ONLY },
  rates: [],
  mixes: [],
  byRegion: [],
  fiscalYearStartMonth: 1,
};
