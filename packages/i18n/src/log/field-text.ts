import { paperText } from '../deal-text';
import type { LogReader } from './reader';
import { numberName } from './value-text';

/** A field of a bank account has its name from the country's own form. */
function accountField({ pack, marketWords }: LogReader, field: string): string | null {
  const own = pack?.payments.accountFields.find(({ name }) => name === field);
  return own === undefined
    ? null
    : marketWords(own.label, `market.${pack?.market}.account.${field}`);
}

const KNOWN_FIELDS = [
  'about',
  'accountNumber',
  'accountOnInvoices',
  'address',
  'assignee',
  'billAmount',
  'brandName',
  'colour',
  'companyNumbers',
  'countryCode',
  'currencyCode',
  'dateForm',
  'designer',
  'deviceLimit',
  'dueOn',
  'dueTime',
  'email',
  'givesTo',
  'gridCompany',
  'hasNoTaxNumber',
  'hiddenPages',
  'isAccountLinked',
  'issuer',
  'language',
  'legalName',
  'lender',
  'loadKw',
  'logDays',
  'logoFileId',
  'marketCode',
  'measurementSystem',
  'meterNumber',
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
  'ownValue',
  'owner',
  'partner',
  'pays',
  'phases',
  'phone',
  'phone2',
  'phoneE164',
  'photoFileId',
  'pin',
  'region',
  'registration',
  'rights',
  'role',
  'roofType',
  'sizeKwp',
  'source',
  'stage',
  'subject',
  'tariff',
  'taxName',
  'taxRate',
  'taxRegistrations',
  'timeZone',
  'title',
  'type',
  'types',
  'use',
  'validUntil',
  'valueAmount',
  'website',
  'yearlyUse',
] as const;

/** The name of a customer as one of the papers writes it: `nameOnPanCard`. */
const ON_PAPER = /^nameOn([A-Z]\w*)$/;
function paperField(reader: LogReader, field: string): string | null {
  const [, paper] = ON_PAPER.exec(field) ?? [];
  if (paper === undefined) return null;
  const type = `${paper.charAt(0).toLowerCase()}${paper.slice(1)}`;
  return reader.t('field.nameOn', { paper: paperText(reader, type) });
}

/** A field of a newer release has no word here yet: its own name stands in. */
export function fieldText(reader: LogReader, field: string): string {
  const known = KNOWN_FIELDS.find((each) => each === field);
  if (known !== undefined) return reader.t(`field.${known}`);
  return accountField(reader, field) ?? paperField(reader, field) ?? field;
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
