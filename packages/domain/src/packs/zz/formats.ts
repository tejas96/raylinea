import { DAY_FIRST, type FormatPack, withLatinDigits } from '../../format/pack';
import { GENERAL_MARKET } from '../../market/code';

/** What is read before a company has named its country. Then that country's line in `countries` stands here. */
export const ZZ_FORMATS: FormatPack = {
  id: GENERAL_MARKET,
  isGeneral: true,
  name: { en: 'Another country' },
  locale: withLatinDigits('en'),
  languages: [],
  datePatterns: DAY_FIRST,
  /** ISO 4217 for "no currency". */
  currency: 'XXX',
  currencySymbol: null,
  symbolPosition: 'before',
  currencyFractionDigits: 0,
  minorUnitDigits: 2,
  compactSteps: [
    { from: 1e9, divisor: 1e9, suffix: 'B' },
    { from: 1e6, divisor: 1e6, suffix: 'M' },
    { from: 1e3, divisor: 1e3, suffix: 'K' },
  ],
  clock: '24h',
  timeZone: 'UTC',
  timeZones: [],
  firstDayOfWeek: 1,
  taxIdLabel: 'Tax number',
  /** Without a code of its own: a number is then written with its `+` and the code of its country. */
  phone: {
    dialCode: '',
    nsnGroups: [],
    nsnMarks: [],
    nsnLength: 15,
    nsnMin: 7,
    nsnMax: 15,
    pattern: null,
    mobile: null,
    areaCode: null,
    trunkPrefix: '',
    placeholder: '',
  },
  measurementSystem: 'metric',
};
