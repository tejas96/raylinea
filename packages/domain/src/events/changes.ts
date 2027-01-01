import { canonicalJson } from '../format/same-content';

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

const SECRET = /password|secret|token/i;

/** The first name of a secret in what an event is about to keep, or `null`. The log never holds one. */
export function secretNameIn(kept: Readonly<Record<string, unknown>>): string | null {
  return Object.keys(kept).find((name) => SECRET.test(name)) ?? null;
}
