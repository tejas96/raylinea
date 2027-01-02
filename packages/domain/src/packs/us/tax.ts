import { PLAIN_NUMBER } from '../../identity/pack';
import type { TaxPack } from '../../tax/pack';
import { US_SALES_TAX } from './sales-tax';

/** The first two digits that the tax office has given out. The list grows, so another one is only asked about. */
const EIN_PREFIXES = '0[1-6]|1[0-6]|2[0-7]|3[0-9]|4[0-8]|5[0-9]|6[0-8]|7[1-7]|8[0-8]|9[0-5]|98|99';

/** The United States: sales tax of the state and its towns, none of the country. */
export const US_TAX: TaxPack = {
  scheme: 'Sales tax',
  strategy: 'document_level',
  registrationTypes: [
    {
      ...PLAIN_NUMBER,
      type: 'US_EIN',
      signs: 9,
      name: { en: 'EIN' },
      pattern: '^[0-9]{9}$',
      format: { en: 'Nine digits, as in 12-3456789' },
      ignores: '-',
      usual: `^(?:${EIN_PREFIXES})`,
      shape: '##-#######',
    },
  ],
  placeOfSupply: {
    samePlace: [{ code: 'Sales tax', parts: 1 }],
    differentPlace: [{ code: 'Sales tax', parts: 1 }],
  },
  rates: [],
  mixes: [],
  byRegion: US_SALES_TAX,
  fiscalYearStartMonth: 1,
};
