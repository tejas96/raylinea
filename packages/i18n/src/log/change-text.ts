import type { EventChanges, PlainValue } from '@raylinea/domain';
import { fieldText } from './field-text';
import type { LogReader } from './reader';
import { SAID, SAID_WHOLE } from './value-text';

type Parts = Readonly<Record<string, PlainValue>>;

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
