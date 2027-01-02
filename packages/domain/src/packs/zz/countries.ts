import type { CountriesPack, CountryStart } from '../../countries/pack';
import { COUNTRY_LINES } from './country-lines';

/** ISO 4217, by the decimals that a currency has. */
const CURRENCIES: Readonly<Record<number, string>> = {
  0: `
  BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX VND VUV XAF XOF XPF
  `,
  2: `
  AED AFN ALL AMD AOA ARS AUD AWG AZN BAM BBD BDT BMD BND BOB BRL BSD BTN
  BWP BYN BZD CAD CDF CHF CNY COP CRC CUP CVE CZK DKK DOP DZD EGP ERN ETB
  EUR FJD FKP GBP GEL GHS GIP GMD GTQ GYD HKD HNL HTG HUF IDR ILS INR IRR
  JMD KES KGS KHR KPW KYD KZT LAK LBP LKR LRD LSL MAD MDL MGA MKD MMK MNT
  MOP MRU MUR MVR MWK MXN MYR MZN NAD NGN NIO NOK NPR NZD PAB PEN PGK PHP
  PKR PLN QAR RON RSD RUB SAR SBD SCR SDG SEK SGD SHP SLE SOS SRD SSP STN
  SVC SYP SZL THB TJS TMT TOP TRY TTD TWD TZS UAH USD UYU UZS VED VES WST
  XCD XCG YER ZAR ZMW ZWG
  `,
  3: 'BHD IQD JOD KWD LYD OMR TND',
};

const wordsOf = (text: string) => text.split(/\s+/).filter((word) => word !== '');

const whole = (text: string | undefined) => {
  const value = Number(text);
  if (!Number.isInteger(value)) throw new RangeError(`not a whole number: ${text}`);
  return value;
};

/** One line of the table. The pack's schema then checks each value, as it does for a stored pack. */
function startOf(line: string): CountryStart {
  const [code = '', currency = '', sign = '', side, locale = '', dialCode = '', trunk, ...rest] =
    wordsOf(line);
  const [digits = '', firstDayOfWeek, clock, dateForm, units, zones = ''] = rest;
  const [usual, fewest, most] = digits.split('/');
  return {
    code,
    currency,
    currencySymbol: sign,
    symbolPosition: side === 'after' ? 'after' : 'before',
    locale,
    dialCode,
    trunkPrefix: trunk === undefined || trunk === '-' ? '' : trunk,
    nsnLength: whole(usual),
    nsnMin: whole(fewest),
    nsnMax: whole(most),
    firstDayOfWeek: whole(firstDayOfWeek) as CountryStart['firstDayOfWeek'],
    clock: clock as CountryStart['clock'],
    dateForm: dateForm as CountryStart['dateForm'],
    measurementSystem: units as CountryStart['measurementSystem'],
    timeZones: zones.split(','),
  };
}

export const ZZ_COUNTRIES: CountriesPack = {
  countries: COUNTRY_LINES.trim().split('\n').map(startOf),
  currencies: Object.fromEntries(
    Object.entries(CURRENCIES).flatMap(([digits, codes]) =>
      wordsOf(codes).map((code) => [code, Number(digits)]),
    ),
  ),
};
