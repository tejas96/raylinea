import {
  ALL_PAGES,
  ALL_RIGHTS,
  addressLines,
  DATE_FORMS,
  type EventChanges,
  formatPhone,
  formatTime,
  MEASUREMENT_SYSTEMS,
  monthNames,
  NUMBER_RESTARTS,
  type PlainValue,
  ROLE_PRESETS,
  shareTextOf,
} from '@raylinea/domain';
import type { LogReader } from './reader';

type Say = (reader: LogReader, value: string) => string;
type Parts = Readonly<Record<string, PlainValue>>;

const MONTH_NAME_FROM = 1;

/** A role's own name, or the reader's word for a ready one. */
export function roleText({ t }: Pick<LogReader, 't'>, role: string): string {
  const ready = ROLE_PRESETS.find((each) => each === role);
  return ready === undefined ? role : t(`role.${ready}`);
}

export function rightText({ t }: Pick<LogReader, 't'>, right: string): string {
  const known = ALL_RIGHTS.find((each) => each === right);
  return known === undefined ? right : t(`right.${known}`);
}

export function pageText({ t }: Pick<LogReader, 't'>, page: string): string {
  const known = ALL_PAGES.find((each) => each === page);
  return known === undefined ? page : t(`page.${known}`);
}

export function regionText({ pack, marketWords }: LogReader, code: string): string {
  const region = pack?.address.regions.find((each) => each.code === code);
  if (region === undefined) return code;
  return marketWords({ en: region.name }, `market.${pack?.market}.region.${code}`);
}

/** What the country calls a licence or a tax number. */
export function registrationText({ pack, marketWords }: LogReader, type: string): string {
  const kind = pack?.identity.registrations.find((each) => each.type === type);
  return kind === undefined ? type : marketWords(kind.name, `market.${type}.name`);
}

const countryText: Say = ({ language }, code) =>
  new Intl.DisplayNames(language, { type: 'region' }).of(code) ?? code;

const pictureText: Say = ({ t }) => t('change.picture');

/** Fields whose stored value is a name of ours, or another form than people write. */
const SAID: Readonly<Record<string, Say>> = {
  dueOn: ({ dayOf }, value) => dayOf(value),
  validUntil: ({ dayOf }, value) => dayOf(value),
  dueTime: ({ pack }, value) =>
    pack === null ? value : formatTime(pack.formats, value.slice(0, 'HH:mm'.length)),
  phoneE164: ({ pack }, value) => (pack === null ? value : formatPhone(pack.formats, value)),
  logoFileId: pictureText,
  photoFileId: pictureText,
  moneyYearStartMonth: ({ language }, value) =>
    monthNames(language)[Number(value) - MONTH_NAME_FROM] ?? value,
  measurementSystem: ({ t }, value) => {
    const known = MEASUREMENT_SYSTEMS.find((each) => each === value);
    return known === undefined ? value : t(`units.${known}`);
  },
  numberRestarts: ({ t }, value) => {
    const known = NUMBER_RESTARTS.find((each) => each === value);
    return known === undefined ? value : t(`numberRestart.${known}`);
  },
  countryCode: countryText,
  // The general market is no country, and only its own pack has a word for it.
  marketCode: (reader, value) =>
    reader.pack?.market === value
      ? reader.marketWords(reader.pack.formats.name, `market.${value}.name`)
      : countryText(reader, value),
  taxRate: (_, value) => `${shareTextOf(Number(value))}%`,
  dateForm: ({ t }, value) => {
    const known = DATE_FORMS.find((each) => each === value);
    return known === undefined ? value : t(`dateForm.${known}`);
  },
  region: regionText,
  registration: registrationText,
  role: roleText,
  givesTo: roleText,
  rights: rightText,
  hiddenPages: pageText,
};

const numberName = (
  { marketWords }: LogReader,
  { type, name }: { readonly type: string; readonly name: { readonly en: string } },
) => marketWords(name, `market.${type}.name`);

const numbersSaid = (reader: LogReader, numbers: Parts) => {
  const { pack } = reader;
  const all = [...(pack?.tax.registrationTypes ?? []), ...(pack?.identity.companyNumbers ?? [])];
  return Object.entries(numbers)
    .filter(([, value]) => value !== null && value !== '')
    .map(([type, value]) => {
      const spec = all.find((each) => each.type === type);
      return `${spec === undefined ? type : numberName(reader, spec)} ${String(value)}`;
    });
};

/** Fields with fields in them, as a paper of the country prints them. */
const SAID_WHOLE: Readonly<Record<string, (reader: LogReader, parts: Parts) => readonly string[]>> =
  {
    address: ({ pack }, parts) => {
      const address = Object.fromEntries(
        Object.entries(parts).map(([name, value]) => [name, String(value ?? '')]),
      );
      return pack === null
        ? Object.values(address).filter((part) => part !== '')
        : addressLines(pack.address, address);
    },
    companyNumbers: numbersSaid,
    taxRegistrations: numbersSaid,
  };

/** A field of a bank account has its name from the country's own form. */
function accountField({ pack, marketWords }: LogReader, field: string): string | null {
  const own = pack?.payments.accountFields.find(({ name }) => name === field);
  return own === undefined
    ? null
    : marketWords(own.label, `market.${pack?.market}.account.${field}`);
}

const KNOWN_FIELDS = [
  'about',
  'accountOnInvoices',
  'address',
  'assignee',
  'brandName',
  'colour',
  'companyNumbers',
  'countryCode',
  'currencyCode',
  'dateForm',
  'deviceLimit',
  'dueOn',
  'dueTime',
  'email',
  'givesTo',
  'hasNoTaxNumber',
  'hiddenPages',
  'issuer',
  'legalName',
  'logDays',
  'logoFileId',
  'marketCode',
  'measurementSystem',
  'moneyYearStartMonth',
  'name',
  'nextNumber',
  'note',
  'number',
  'numberDigits',
  'numberLetters',
  'numberPattern',
  'numberRestarts',
  'numberSign',
  'phoneE164',
  'photoFileId',
  'region',
  'registration',
  'rights',
  'role',
  'subject',
  'taxName',
  'taxRate',
  'taxRegistrations',
  'timeZone',
  'title',
  'validUntil',
  'website',
] as const;

/** One field of a change, old and new, as a person reads both. */
export interface SaidChange {
  readonly key: string;
  readonly field: string;
  readonly from: string;
  readonly to: string;
}

const isParts = (value: PlainValue): value is Parts =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Only what the other side does not have: of thirty rights the one that changed, of five numbers too. */
function apart(field: string, value: PlainValue, other: PlainValue): PlainValue {
  if (Array.isArray(value) && Array.isArray(other)) {
    return value.filter((each) => !other.includes(each));
  }
  if (!isParts(value) || field === 'address') return value;
  const held = isParts(other) ? other : {};
  return Object.fromEntries(Object.entries(value).filter(([name, each]) => held[name] !== each));
}

/** A field of a newer release has no word here yet: its own name stands in. */
function fieldText(reader: LogReader, field: string): string {
  const known = KNOWN_FIELDS.find((each) => each === field);
  return known === undefined ? (accountField(reader, field) ?? field) : reader.t(`field.${known}`);
}

function saidOf(reader: LogReader, field: string, value: PlainValue): string {
  const { t } = reader;
  const partOf = (part: PlainValue): string => {
    if (typeof part === 'boolean') return part ? t('change.yes') : t('change.no');
    const text = String(part ?? '');
    return SAID[field]?.(reader, text) ?? text;
  };
  // No list of roles is every role, and an empty list none.
  if (field === 'givesTo' && value === null) return t('change.everybody');
  const whole = isParts(value) ? SAID_WHOLE[field]?.(reader, value) : undefined;
  const parts = typeof value === 'object' && value !== null ? Object.values(value) : [value];
  const said = whole ?? parts.filter((part) => part !== null && part !== '').map(partOf);
  return said.length === 0 ? t('change.nothing') : said.join(', ');
}

type Changes = readonly {
  readonly field: string;
  readonly from: PlainValue;
  readonly to: PlainValue;
}[];

/** As a stored event holds them, or as its answer lists them. */
const listed = (changes: Changes | EventChanges): Changes =>
  Array.isArray(changes)
    ? (changes as Changes)
    : Object.entries(changes as EventChanges).map(([field, change]) => ({ field, ...change }));

/**
 * A company that goes under the general rules, or comes from them, changes its market and its country. For
 * who reads it that is one thing: from India to Kenya.
 */
function withOneCountry(changes: Changes): Changes {
  const market = changes.find(({ field }) => field === 'marketCode');
  const country = changes.find(({ field }) => field === 'countryCode');
  if (market === undefined || country === undefined) return changes;
  const one = {
    field: country.field,
    from: country.from ?? market.from,
    to: country.to ?? market.to,
  };
  return changes.filter((each) => each !== market).map((each) => (each === country ? one : each));
}

/** What changed in a record. A list shows only what came and what went. */
export function changesText(
  reader: LogReader,
  changes: Changes | EventChanges,
): readonly SaidChange[] {
  return withOneCountry(listed(changes)).map(({ field, from, to }) => ({
    key: field,
    field: fieldText(reader, field),
    from: saidOf(reader, field, apart(field, from, to)),
    to: saidOf(reader, field, apart(field, to, from)),
  }));
}

const LEAST_SEARCHED = 3;

/** A person looks for the name of the number, and the log keeps all tax numbers of a company in one field. */
function marketFieldsNamed(reader: LogReader, holds: (name: string) => boolean): readonly string[] {
  const { tax, identity, payments } = reader.pack ?? {};
  const isIn = (kinds: readonly Parameters<typeof numberName>[1][] | undefined) =>
    (kinds ?? []).some((kind) => holds(numberName(reader, kind)));
  return [
    ...(isIn(tax?.registrationTypes) ? ['taxRegistrations'] : []),
    ...(isIn(identity?.companyNumbers) ? ['companyNumbers'] : []),
    ...(payments?.accountFields ?? [])
      .map(({ name }) => name)
      .filter((name) => holds(accountField(reader, name) ?? '')),
  ];
}

/** The fields whose names hold the words that somebody types: the server knows none of them. */
export function fieldsNamed(reader: LogReader, words: string): readonly string[] {
  const typed = words.trim().toLowerCase();
  if (typed.length < LEAST_SEARCHED) return [];
  const holds = (name: string) => name.toLowerCase().includes(typed);
  return [
    ...KNOWN_FIELDS.filter((field) => holds(fieldText(reader, field))),
    ...marketFieldsNamed(reader, holds),
  ];
}
