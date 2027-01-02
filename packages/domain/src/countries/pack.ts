import type { DateForm } from '../format/date-forms';
import type { FormatPack, MeasurementSystem, PhoneFormats } from '../format/pack';

/** Where a company in one country starts, before it chose anything. None of it is a rule of the country. */
export interface CountryStart
  extends Pick<PhoneFormats, 'dialCode' | 'trunkPrefix' | 'nsnLength' | 'nsnMin' | 'nsnMax'>,
    Pick<FormatPack, 'locale' | 'clock' | 'firstDayOfWeek' | 'symbolPosition' | 'timeZones'> {
  /** ISO 3166-1 alpha-2. Its name comes from the reader's own device. */
  readonly code: string;
  readonly currency: string;
  /** Of that currency in this country. */
  readonly currencySymbol: string;
  readonly dateForm: DateForm;
  readonly measurementSystem: MeasurementSystem;
}

/** `pack.countries`: the countries that the general pack serves. Empty in the pack of one country. */
export interface CountriesPack {
  readonly countries: readonly CountryStart[];
  /** ISO 4217: each currency that a company may choose, with its decimals. */
  readonly currencies: Readonly<Record<string, number>>;
}

export const NO_COUNTRIES: CountriesPack = { countries: [], currencies: {} };
