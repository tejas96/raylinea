import { readingOf } from '../../market/sources';

const { proven, unproven } = readingOf('2027-01-02');

const CLDR =
  'https://github.com/unicode-org/cldr-json/tree/49.1.0/cldr-json/cldr-core/supplemental';
const ISO_4217 =
  'https://www.six-group.com/dam/download/financial-information/data-center/iso-currrency/lists/list-one.xml';

export const ZZ_SOURCES = [
  unproven('countries.countries.code', CLDR, 'ISO 3166-1, as CLDR lists it.'),
  proven(
    'countries.currencies',
    ISO_4217,
    'The list of 17 September 2026, with the decimals of each.',
  ),
  unproven(
    'countries.countries.currency',
    CLDR,
    'CLDR: the one in use. Where there are two, its own.',
  ),
  unproven('countries.countries.currencySymbol', null, 'From CLDR, by way of Intl.'),
  unproven('countries.countries.locale', CLDR, 'The language that CLDR calls the likely one.'),
  unproven('countries.countries.firstDayOfWeek', CLDR),
  unproven('countries.countries.clock', CLDR),
  unproven('countries.countries.dateForm', null, 'The short date of CLDR, by way of Intl.'),
  unproven('countries.countries.measurementSystem', CLDR),
  unproven(
    'countries.countries.timeZones',
    'https://www.iana.org/time-zones',
    'The IANA list. Which has the most people is common knowledge.',
  ),
  unproven(
    'countries.countries.dialCode',
    'https://github.com/catamphetamine/libphonenumber-js',
    'The metadata of libphonenumber 1.13.19, which follows the lists of the ITU.',
  ),
  unproven('tax.fiscalYearStartMonth', null, 'January, as a start. A company sets its own month.'),
  unproven(
    'tax.registrationTypes',
    null,
    'Any text is taken: the form of the number is not known.',
  ),
  unproven('identity.registrations', null, 'Whether a licence is needed is not known.'),
  unproven(
    'channels.adverts',
    null,
    'The law on adverts is not known, so none goes out by itself.',
  ),
  unproven('channels.recordingNeeds', null, 'Not known, so all sides have to agree.'),
  unproven('payments.ways', null, 'Three that are known in every country.'),
  unproven('payments.surcharge', null, 'Not known, so no customer is asked for more.'),
  unproven('company.keepTimes', null, 'Not known, so none is named.'),
  unproven('company.logTime', null, 'Not known: the longest time of our other packs.'),
  unproven('company.withdrawal', null, 'Not known, so none is named.'),
];
