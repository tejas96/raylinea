import { canonicalJson } from '../format/same-content';
import { hiddenNumber } from '../identity/number-check';
import type { Right } from '../rights';

/** What a log line can hold of a value. */
export type PlainValue =
  | string
  | number
  | boolean
  | null
  | readonly PlainValue[]
  | { readonly [key: string]: PlainValue };

export interface ValueChange {
  readonly from: PlainValue;
  readonly to: PlainValue;
}

/** Old and new value by the field's stable name. Its words are `field.<name>`. */
export type EventChanges = Readonly<Record<string, ValueChange>>;

/** More that the sentence of an event needs, by name. */
export type EventFacts = Readonly<Record<string, PlainValue>>;

const sameValue = (a: PlainValue, b: PlainValue) => canonicalJson(a) === canonicalJson(b);

/** The fields of `after` whose value is another one than in `before`. */
export function changesBetween(
  before: Readonly<Record<string, PlainValue | undefined>>,
  after: Readonly<Record<string, PlainValue | undefined>>,
): EventChanges {
  return Object.fromEntries(
    Object.entries(after).flatMap(([field, to]) => {
      const from = before[field] ?? null;
      return to === undefined || sameValue(from, to) ? [] : [[field, { from, to }]];
    }),
  );
}

/** A field that holds money ends with this, in every module, so that it can be kept from some eyes. */
const MONEY = /Amount$/;

function moneyless(kept: unknown): unknown {
  if (Array.isArray(kept)) return kept.map(moneyless);
  if (typeof kept !== 'object' || kept === null) return kept;
  return Object.fromEntries(
    Object.entries(kept).flatMap(([name, value]) =>
      MONEY.test(name) ? [] : [[name, moneyless(value)]],
    ),
  );
}

/** What an event or a notice keeps, as this reader may see it: without the amounts of money, or whole. */
export function withoutMoney<Kept extends EventChanges | EventFacts>(
  kept: Kept,
  reader: ReadonlySet<Right>,
): Kept {
  return reader.has('money.see') ? kept : (moneyless(kept) as Kept);
}

/** The numbers of a company with an office. Some hold the number of a person, as a GSTIN holds a PAN. */
const IDENTITY = ['companyNumbers', 'taxRegistrations'];

const DIGIT = /\d/;
const HIDDEN = '•';

const masked = (value: PlainValue): PlainValue => {
  if (typeof value !== 'string' || !DIGIT.test(value) || value.startsWith(HIDDEN)) return value;
  return hiddenNumber(value);
};

function maskedNumbers(value: PlainValue): PlainValue {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return masked(value);
  return Object.fromEntries(Object.entries(value).map(([type, each]) => [type, masked(each)]));
}

/** The changes without the numbers that identify somebody: their last signs tell old from new. */
export function withoutIdentity(changes: EventChanges): EventChanges {
  return Object.fromEntries(
    Object.entries(changes).map(([field, change]) => [
      field,
      IDENTITY.includes(field)
        ? { from: maskedNumbers(change.from), to: maskedNumbers(change.to) }
        : change,
    ]),
  );
}

const SECRET = /password|secret|token/i;

/** The first name of a secret in what an event is about to keep, or `null`. The log never holds one. */
export function secretNameIn(kept: Readonly<Record<string, unknown>>): string | null {
  return Object.keys(kept).find((name) => SECRET.test(name)) ?? null;
}
