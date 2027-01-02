import { inThrees } from '../format/calling-codes';
import { type DateForm, datePatternsOf } from '../format/date-forms';
import { isUiLanguage } from '../format/languages';
import { type FormatPack, withLatinDigits } from '../format/pack';
import type { MarketPack } from '../market/pack';
import { type BasisPoints, basisPoints } from '../money/basis-points';
import type { TaxPack } from '../tax/pack';
import type { CountryStart } from './pack';

export const OWN_TAX_NAME_MAX = 30;

/** What a company under the general pack chose for itself: what the pack of one country would say. */
export interface OwnRules {
  readonly countryCode: string;
  readonly currencyCode: string;
  /** `null`: it gave none, and no screen makes one up. */
  readonly taxName: string | null;
  /** In basis points. `null`: not known, which is not zero. */
  readonly taxRate: number | null;
  /** One of `DATE_FORMS`. */
  readonly dateForm: string;
}

/** By what a company's pack is found. `own` is there under the general pack alone. */
export interface CompanyMarket {
  readonly marketCode: string;
  readonly own: OwnRules | null;
}

/** Two decimals, as most currencies have: for one that left the list while a company still uses it. */
const USUAL_DIGITS = 2;
/** No start was ever set for it: it holds since before the first paper. */
const ALWAYS = '1970-01-01';

const startOf = ({ countries }: MarketPack, code: string): CountryStart | undefined =>
  countries.countries.find((country) => country.code === code);

/** What a country without a pack of its own starts with, or `null` for one that the pack does not serve. */
export function startRulesOf(
  pack: MarketPack,
  countryCode: string,
): (OwnRules & { readonly dateForm: DateForm }) | null {
  const start = startOf(pack, countryCode);
  if (start === undefined) return null;
  const { currency, dateForm } = start;
  return { countryCode, currencyCode: currency, taxName: null, taxRate: null, dateForm };
}

/** Whether the pack knows the country and the currency that somebody chose under it. */
export const servesRules = (pack: MarketPack, { countryCode, currencyCode }: OwnRules): boolean =>
  startOf(pack, countryCode) !== undefined &&
  Object.hasOwn(pack.countries.currencies, currencyCode);

/** The pack with the one country that a company needs of it. */
export const withOnlyCountry = (pack: MarketPack, countryCode: string): MarketPack => {
  const start = startOf(pack, countryCode);
  const countries = { ...pack.countries, countries: start === undefined ? [] : [start] };
  return { ...pack, countries };
};

function formatsOf(pack: MarketPack, own: OwnRules): FormatPack {
  const { formats, countries } = pack;
  const digits = countries.currencies[own.currencyCode] ?? USUAL_DIGITS;
  const chosen = {
    ...formats,
    currency: own.currencyCode,
    minorUnitDigits: digits,
    datePatterns: datePatternsOf(own.dateForm),
  };
  const start = startOf(pack, own.countryCode);
  if (start === undefined) return chosen;
  const { locale, dialCode, trunkPrefix, nsnLength, nsnMin, nsnMax, timeZones } = start;
  const language = new Intl.Locale(locale).language;
  return {
    ...chosen,
    locale: withLatinDigits(locale),
    languages: isUiLanguage(language) ? [language] : [],
    // The sign is the one that this country writes for its own money. Another one comes from Intl.
    currencySymbol: own.currencyCode === start.currency ? start.currencySymbol : null,
    symbolPosition: start.symbolPosition,
    clock: start.clock,
    firstDayOfWeek: start.firstDayOfWeek,
    timeZone: timeZones[0] ?? formats.timeZone,
    timeZones,
    measurementSystem: start.measurementSystem,
    phone: {
      ...formats.phone,
      dialCode,
      trunkPrefix,
      nsnLength,
      nsnMin,
      nsnMax,
      // No list of ours says how the country groups them.
      nsnGroups: inThrees('0'.repeat(nsnLength))
        .split(' ')
        .map(({ length }) => length),
    },
  };
}

function taxOf(tax: TaxPack, { taxName, taxRate }: OwnRules): TaxPack {
  const scheme = taxName ?? tax.scheme;
  const only = [{ code: scheme, parts: 1 }];
  const rates = (rate: BasisPoints) => [
    { id: 'own', name: { en: scheme }, rate, from: ALWAYS, until: null },
  ];
  return {
    ...tax,
    scheme,
    placeOfSupply: { samePlace: only, differentPlace: only },
    rates: taxRate === null ? [] : rates(basisPoints(taxRate)),
  };
}

/**
 * **The pack a company is read by.** Under the pack of its country that is the pack as it is. Under the
 * general one the company's own choices stand where a country's facts would, so whoever reads a fact by its
 * name asks nobody which of the two it is. What neither says is absent.
 */
export function companyPack(pack: MarketPack, own: OwnRules | null): MarketPack {
  if (own === null || !pack.formats.isGeneral) return pack;
  const { taxName } = own;
  return {
    ...pack,
    formats: formatsOf(pack, own),
    tax: taxOf(pack.tax, own),
    terms: taxName === null ? pack.terms : { ...pack.terms, taxName: { en: taxName } },
  };
}
