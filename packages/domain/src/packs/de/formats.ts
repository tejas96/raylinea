import { type FormatPack, withLatinDigits } from '../../format/pack';
import { DE_MARKET } from '../../market/code';

/**
 * The area codes that are told apart by their first digits: the cities of two and three digits, mobile and
 * service numbers, and the four digits of the rest outside the east. An eastern code can have four or
 * five digits, so such a number stands ungrouped.
 */
const AREA_CODES = [
  '30|40|69|89',
  '1[5-7][0-9]',
  '[789]00',
  '[2-9][0-9]1',
  '20[2389]|21[24]|228|234|335|34[05]|3[5-9]5|906',
  '[24-9][0-9]{3}',
].join('|');

export const DE_FORMATS: FormatPack = {
  id: DE_MARKET,
  isGeneral: false,
  name: { en: 'Germany' },
  locale: withLatinDigits('de-DE'),
  languages: ['de', 'en'],
  datePatterns: {
    full: '{dd}.{mm}.{year}',
    dayMonth: '{dd}.{mm}.',
    monthYear: '{month} {year}',
    long: '{day}. {month} {year}',
  },
  currency: 'EUR',
  currencySymbol: '€',
  symbolPosition: 'after',
  currencyFractionDigits: 0,
  minorUnitDigits: 2,
  /** Thousands are written in full. The space never breaks. */
  compactSteps: [
    { from: 1e9, divisor: 1e9, suffix: '\u00a0Mrd.' },
    { from: 1e6, divisor: 1e6, suffix: '\u00a0Mio.' },
  ],
  clock: '24h',
  timeZone: 'Europe/Berlin',
  timeZones: ['Europe/Berlin'],
  firstDayOfWeek: 1,
  taxIdLabel: 'USt-IdNr.',
  phone: {
    dialCode: '+49',
    nsnGroups: [],
    nsnMarks: [],
    nsnLength: 11,
    nsnMin: 6,
    nsnMax: 13,
    pattern: '^[1-9][0-9]{5,12}$',
    mobile: '^1[5-7][0-9]{8,9}$',
    areaCode: AREA_CODES,
    trunkPrefix: '0',
    placeholder: '171 2345678',
  },
  measurementSystem: 'metric',
};
