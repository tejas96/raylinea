import { PLAIN_NUMBER, TELLS_REGION } from '../../identity/pack';
import { basisPoints } from '../../money/basis-points';
import type { TaxPack } from '../../tax/pack';

const NEW_RATES = '2025-09-22';
const OLD_RATES = { from: '2022-07-18', until: '2025-09-21' };

/** India: GST. */
export const IN_TAX: TaxPack = {
  scheme: 'GST',
  strategy: 'per_line_rate',
  registrationTypes: [
    {
      ...PLAIN_NUMBER,
      type: 'IN_GST',
      signs: 15,
      name: { en: 'GSTIN' },
      /* 2-digit state code · 10-character PAN · entity number · the letter Z · the check character. */
      pattern: '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$',
      format: { en: '15 characters, as in 27ABCCE1234F1Z2' },
      ignores: '-',
      check: 'gstin',
      tells: [
        { what: TELLS_REGION, from: 0, to: 2 },
        { what: 'IN_PAN', from: 2, to: 12 },
      ],
      printedOn: 'head',
    },
  ],
  /* Both parties in one state: CGST and SGST, half each. Across states: IGST, whole. */
  placeOfSupply: {
    samePlace: [
      { code: 'CGST', parts: 1 },
      { code: 'SGST', parts: 1 },
    ],
    differentPlace: [{ code: 'IGST', parts: 1 }],
  },
  rates: [
    {
      id: 'solarGoods',
      name: { en: 'Solar goods' },
      rate: basisPoints(500),
      from: NEW_RATES,
      until: null,
    },
    { id: 'solarGoods', name: { en: 'Solar goods' }, rate: basisPoints(1200), ...OLD_RATES },
    {
      id: 'work',
      name: { en: 'Installation work' },
      rate: basisPoints(1800),
      from: OLD_RATES.from,
      until: null,
    },
    {
      id: 'partsAlone',
      name: { en: 'Battery or inverter sold alone' },
      rate: basisPoints(1800),
      from: NEW_RATES,
      until: null,
    },
  ],
  mixes: [
    {
      id: 'solarSystem',
      from: OLD_RATES.from,
      until: null,
      parts: [
        { rateId: 'solarGoods', share: basisPoints(7000) },
        { rateId: 'work', share: basisPoints(3000) },
      ],
    },
  ],
  byRegion: [],
  /** The Indian financial year opens in April. */
  fiscalYearStartMonth: 4,
};
