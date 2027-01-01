import { basisPoints } from '../../money/basis-points';
import type { TaxPack } from '../../tax/pack';

/** Germany: VAT, one line of tax wherever the two parties are. */
export const DE_TAX: TaxPack = {
  scheme: 'USt',
  strategy: 'per_line_rate',
  registrationTypes: [
    {
      type: 'DE_VAT',
      name: { en: 'USt-IdNr.' },
      pattern: '^DE[1-9][0-9]{8}$',
      format: { en: 'DE and nine digits, as in DE123456788' },
      ignores: '.-/',
      check: 'mod11And10',
      usual: null,
      shape: null,
      keepsMarks: false,
      secretWhen: null,
    },
    {
      type: 'DE_TAX',
      name: { en: 'Steuernummer' },
      /* As on the tax office's letters, or the 13 digits of its electronic form. */
      pattern: '^(?:[0-9]{10,11}|[0-9]{4}0[0-9]{8})$',
      format: { en: 'As on the letter of your tax office, as in 181/815/08155' },
      ignores: '/-.',
      check: 'none',
      usual: null,
      shape: null,
      keepsMarks: true,
      secretWhen: null,
    },
  ],
  placeOfSupply: {
    samePlace: [{ code: 'USt', parts: 1 }],
    differentPlace: [{ code: 'USt', parts: 1 }],
  },
  rates: [
    {
      id: 'solarZero',
      name: { en: 'Solar system for its operator' },
      rate: basisPoints(0),
      from: '2023-01-01',
      until: null,
    },
    {
      id: 'standard',
      name: { en: 'Standard rate' },
      rate: basisPoints(1900),
      from: '2021-01-01',
      until: null,
    },
  ],
  mixes: [],
  byRegion: [],
  fiscalYearStartMonth: 1,
};
