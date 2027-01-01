import { type FormatPack, withLatinDigits } from '../../format/pack';
import { US_MARKET } from '../../market/code';

export const US_FORMATS: FormatPack = {
  id: US_MARKET,
  name: { en: 'United States' },
  locale: withLatinDigits('en-US'),
  languages: ['en'],
  datePatterns: {
    full: '{month} {day}, {year}',
    dayMonth: '{month} {day}',
    monthYear: '{month} {year}',
    long: '{month} {day}, {year}',
  },
  currency: 'USD',
  currencySymbol: '$',
  symbolPosition: 'before',
  currencyFractionDigits: 0,
  minorUnitDigits: 2,
  compactSteps: [
    { from: 1e9, divisor: 1e9, suffix: 'B' },
    { from: 1e6, divisor: 1e6, suffix: 'M' },
    { from: 1e3, divisor: 1e3, suffix: 'K' },
  ],
  clock: '12h',
  /** One of several: a company sets its own, and a site's comes from its place on the map. */
  timeZone: 'America/New_York',
  firstDayOfWeek: 7,
  taxIdLabel: 'EIN',
  phone: {
    dialCode: '+1',
    nsnGroups: [3, 3, 4],
    nsnMarks: ['(', ') ', '-'],
    nsnLength: 10,
    nsnMin: 10,
    nsnMax: 10,
    pattern: '^[2-9][0-9]{2}[2-9][0-9]{6}$',
    mobile: null,
    areaCode: null,
    trunkPrefix: '1',
    placeholder: '(415) 555-0132',
  },
  measurementSystem: 'imperial',
};
