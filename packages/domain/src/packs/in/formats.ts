import { DAY_FIRST, type FormatPack, withLatinDigits } from '../../format/pack';
import { IN_MARKET } from '../../market/code';

export const IN_FORMATS: FormatPack = {
  id: IN_MARKET,
  isGeneral: false,
  name: { en: 'India' },
  /** `en-IN` groups `4,52,471`; the `latn` pin keeps Latin digits whatever tag a pack is authored with. */
  locale: withLatinDigits('en-IN'),
  languages: ['en', 'hi', 'mr'],
  datePatterns: DAY_FIRST,
  currency: 'INR',
  currencySymbol: '₹',
  symbolPosition: 'before',
  currencyFractionDigits: 0,
  /** Paise. */
  minorUnitDigits: 2,
  /** `₹92L`, `₹1.4 Cr`. The source names no thousands rung, so the ladder starts at lakh. */
  compactSteps: [
    { from: 1e7, divisor: 1e7, suffix: ' Cr' },
    { from: 1e5, divisor: 1e5, suffix: 'L' },
  ],
  clock: '12h',
  timeZone: 'Asia/Kolkata',
  timeZones: ['Asia/Kolkata'],
  firstDayOfWeek: 7,
  taxIdLabel: 'GSTIN',
  phone: {
    dialCode: '+91',
    nsnGroups: [5, 5],
    nsnMarks: [],
    nsnLength: 10,
    nsnMin: 10,
    nsnMax: 10,
    pattern: '^[1-9][0-9]{9}$',
    mobile: '^[6-9][0-9]{9}$',
    areaCode: null,
    trunkPrefix: '0',
    placeholder: '98450 27746',
  },
  measurementSystem: 'metric',
};
