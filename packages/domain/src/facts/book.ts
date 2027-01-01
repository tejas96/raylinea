import type { FactValue } from '../conditions/condition';
import type { FactValues } from '../conditions/evaluate';
import type { Right } from '../rights';
import { type FactName, factLineOf, isFactName } from './catalogue';

/** Where a value stands: a screen links to it, and an explanation names it. */
export interface FactSourceRef {
  readonly kind: string;
  readonly id: string;
  readonly field: string;
}

export interface KnownFact {
  readonly value: FactValue;
  readonly source: FactSourceRef;
  /** When the record was last changed, as an ISO instant. */
  readonly at: string;
}

/** All that is known of one record, flat. A name that is not in it was not given. */
export type FactBook = Readonly<Record<string, KnownFact>>;

/** Whether a person with these rights may know a fact of a record that they may see. */
export function mayKnowFact(name: FactName, rights: ReadonlySet<Right>): boolean {
  const { kind, needs } = factLineOf(name);
  if (kind === 'money' && !rights.has('money.see')) return false;
  return needs === undefined || rights.has(needs);
}

/** The book without what the person may not know, and without a name the catalogue does not hold. */
export function factsFor(book: FactBook, rights: ReadonlySet<Right>): FactBook {
  return Object.fromEntries(
    Object.entries(book).filter(([name]) => isFactName(name) && mayKnowFact(name, rights)),
  );
}

/** The values alone, as `evaluateCondition` takes them. */
export function factValues(book: FactBook): FactValues {
  return Object.fromEntries(Object.entries(book).map(([name, { value }]) => [name, value]));
}
