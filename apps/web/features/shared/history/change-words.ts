'use client';
import type { TimelineEvent } from '@raylinea/contracts';
import { type MarketRules, useMarketRules } from '@raylinea/data/react';
import {
  ALL_PAGES,
  ALL_RIGHTS,
  MEASUREMENT_SYSTEMS,
  NUMBER_RESTARTS,
  type PlainValue,
  ROLE_PRESETS,
} from '@raylinea/domain';
import type { Translate } from '@raylinea/i18n';
import { useReader } from '@raylinea/i18n/react';
import { type MarketFormat, useFormat } from '@raylinea/ui';
import { useCallback, useMemo } from 'react';
import { useMoment } from '../use-moment';

interface Told {
  readonly t: Translate;
  readonly format: MarketFormat;
  readonly dayOf: (day: string) => string;
  /** `null` until the market is known. */
  readonly rules: MarketRules | null;
  readonly marketWords: (label: { readonly en: string }, name: string) => string;
}
type Say = (told: Told & { readonly value: string }) => string;
type Parts = Readonly<Record<string, PlainValue>>;

const MONTH_NAME_FROM = 1;

/** Fields whose stored value is a name of ours, or another form than people write. */
const SAID: Readonly<Record<string, Say>> = {
  dueOn: ({ dayOf, value }) => dayOf(value),
  validUntil: ({ dayOf, value }) => dayOf(value),
  dueTime: ({ format, value }) => format.time(value.slice(0, 'HH:mm'.length)),
  phoneE164: ({ format, value }) => format.phone(value),
  logoFileId: ({ t }) => t('change.picture'),
  photoFileId: ({ t }) => t('change.picture'),
  moneyYearStartMonth: ({ format, value }) =>
    format.monthNames()[Number(value) - MONTH_NAME_FROM] ?? value,
  measurementSystem: ({ t, value }) => {
    const known = MEASUREMENT_SYSTEMS.find((each) => each === value);
    return known === undefined ? value : t(`units.${known}`);
  },
  numberRestarts: ({ t, value }) => {
    const known = NUMBER_RESTARTS.find((each) => each === value);
    return known === undefined ? value : t(`numberRestart.${known}`);
  },
  region: ({ rules, marketWords, value }) => {
    const region = rules?.pack.address.regions.find(({ code }) => code === value);
    if (region === undefined) return value;
    return marketWords({ en: region.name }, `market.${rules?.pack.market}.region.${value}`);
  },
  registration: ({ rules, marketWords, value }) => {
    const kind = rules?.pack.identity.registrations.find(({ type }) => type === value);
    return kind === undefined ? value : marketWords(kind.name, `market.${value}.name`);
  },
  role: ({ t, value }) => {
    const ready = ROLE_PRESETS.find((each) => each === value);
    return ready === undefined ? value : t(`role.${ready}`);
  },
  rights: ({ t, value }) => {
    const known = ALL_RIGHTS.find((each) => each === value);
    return known === undefined ? value : t(`right.${known}`);
  },
  hiddenPages: ({ t, value }) => {
    const known = ALL_PAGES.find((each) => each === value);
    return known === undefined ? value : t(`page.${known}`);
  },
};

const numberNamed = ({ rules }: Told, type: string) => {
  const { tax, identity } = rules?.pack ?? {};
  const all = [...(tax?.registrationTypes ?? []), ...(identity?.companyNumbers ?? [])];
  return all.find((each) => each.type === type)?.name.en ?? type;
};

const numbersSaid = (told: Told, numbers: Parts) =>
  Object.entries(numbers)
    .filter(([, value]) => value !== null && value !== '')
    .map(([type, value]) => `${numberNamed(told, type)} ${String(value)}`);

/** Fields with fields in them, as a paper of the country prints them. */
const SAID_WHOLE: Readonly<Record<string, (told: Told, parts: Parts) => readonly string[]>> = {
  address: ({ rules }, parts) => {
    const address = Object.fromEntries(
      Object.entries(parts).map(([name, value]) => [name, String(value ?? '')]),
    );
    return rules?.addressLines(address) ?? Object.values(address).filter((part) => part !== '');
  },
  companyNumbers: numbersSaid,
  taxRegistrations: numbersSaid,
};

/** A field of a bank account has its name from the country's own form, a kind of licence too. */
function marketField({ rules, marketWords }: Told, field: string): string | null {
  const own = rules?.pack.payments.accountFields.find(({ name }) => name === field);
  if (own === undefined) return null;
  return marketWords(own.label, `market.${rules?.pack.market}.account.${field}`);
}

const KNOWN_FIELDS = [
  'about',
  'accountOnInvoices',
  'address',
  'assignee',
  'brandName',
  'colour',
  'companyNumbers',
  'currencyCode',
  'deviceLimit',
  'dueOn',
  'dueTime',
  'email',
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
  'taxRegistrations',
  'timeZone',
  'title',
  'validUntil',
  'website',
] as const;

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

const fieldWord = (told: Told, field: string): string => {
  const known = KNOWN_FIELDS.find((each) => each === field);
  return known === undefined ? (marketField(told, field) ?? field) : told.t(`field.${known}`);
};

function saidOf(told: Told, field: string, value: PlainValue): string {
  const { t } = told;
  const partOf = (part: PlainValue): string => {
    if (typeof part === 'boolean') return part ? t('change.yes') : t('change.no');
    const text = String(part ?? '');
    return SAID[field]?.({ ...told, value: text }) ?? text;
  };
  const whole = isParts(value) ? SAID_WHOLE[field]?.(told, value) : undefined;
  const parts = typeof value === 'object' && value !== null ? Object.values(value) : [value];
  const said = whole ?? parts.filter((part) => part !== null && part !== '').map(partOf);
  return said.length === 0 ? t('change.nothing') : said.join(', ');
}

function useTold(): Told {
  const { t, marketWords } = useReader();
  const format = useFormat();
  const { dayOf } = useMoment();
  const market = useMarketRules();
  const rules = market.kind === 'ready' ? market.value : null;
  return useMemo(
    () => ({ t, format, marketWords, rules, dayOf: (day) => dayOf(day, 'inText') }),
    [t, format, marketWords, rules, dayOf],
  );
}

/** What changed in a record, old and new, as a person reads both. */
export function useChangeWords(): (changes: TimelineEvent['changes']) => readonly SaidChange[] {
  const told = useTold();
  return useCallback(
    (changes: TimelineEvent['changes']) =>
      changes.map(({ field, from, to }) => ({
        key: field,
        field: fieldWord(told, field),
        from: saidOf(told, field, apart(field, from, to)),
        to: saidOf(told, field, apart(field, to, from)),
      })),
    [told],
  );
}

const LEAST_SEARCHED = 3;

/** A person looks for the name of the number, and the log keeps all tax numbers of a company in one field. */
function marketFieldsNamed(told: Told, holds: (name: string) => boolean): readonly string[] {
  const { tax, identity, payments } = told.rules?.pack ?? {};
  const isIn = (kinds: readonly { readonly name: { readonly en: string } }[] | undefined) =>
    (kinds ?? []).some(({ name }) => holds(name.en));
  return [
    ...(isIn(tax?.registrationTypes) ? ['taxRegistrations'] : []),
    ...(isIn(identity?.companyNumbers) ? ['companyNumbers'] : []),
    ...(payments?.accountFields ?? [])
      .map(({ name }) => name)
      .filter((name) => holds(marketField(told, name) ?? '')),
  ];
}

/** The fields whose names hold the words that somebody types: the server knows none of them. */
export function useFieldsNamed(): (words: string) => readonly string[] {
  const told = useTold();
  return (words) => {
    const typed = words.trim().toLowerCase();
    if (typed.length < LEAST_SEARCHED) return [];
    const holds = (name: string) => name.toLowerCase().includes(typed);
    return [
      ...KNOWN_FIELDS.filter((field) => holds(fieldWord(told, field))),
      ...marketFieldsNamed(told, holds),
    ];
  };
}
