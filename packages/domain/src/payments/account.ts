import type { PackLabel } from '../format/languages';
import { passesCheck } from '../identity/check-digits';
import { hiddenNumber } from '../identity/number-check';
import { ibanProblem } from './iban';
import type { AccountField, PaymentsPack } from './pack';

export type AccountProblem =
  | { readonly field: string; readonly reason: 'unknownField' | 'missing' }
  | {
      readonly field: string;
      readonly reason: 'malformed' | 'wrongCheck';
      readonly format: PackLabel;
    }
  /** An IBAN has the signs that its own country gives it, in every market. */
  | { readonly field: string; readonly reason: 'unknownCountry'; readonly country: string }
  | {
      readonly field: string;
      readonly reason: 'wrongLength';
      readonly country: string;
      readonly signs: number;
      readonly typedSigns: number;
    };

const COUNTRY = /^[A-Z]{2}/;

/** What an IBAN says of itself before its sum is tried; `null` leaves it to the pattern and the sum. */
function ibanDoubt(field: string, value: string): AccountProblem | null {
  const country = COUNTRY.exec(value)?.[0];
  const problem = country === undefined ? null : ibanProblem(value);
  if (country === undefined || problem === null) return null;
  if (problem.kind === 'country') return { field, reason: 'unknownCountry', country };
  const { signs, typedSigns } = problem;
  return signs === typedSigns ? null : { field, reason: 'wrongLength', country, signs, typedSigns };
}

export interface AccountCheck {
  /** The values as they are stored. */
  readonly values: Readonly<Record<string, string>>;
  readonly problems: readonly AccountProblem[];
}

function plainOf({ pattern, keepsCase }: AccountField, typed: string): string {
  if (pattern === null) return typed.trim();
  const plain = typed.normalize('NFKC').replace(/\s/g, '');
  return keepsCase ? plain : plain.toUpperCase();
}

function problemOf(field: AccountField, value: string): AccountProblem | null {
  const { name, pattern, isRequired, check } = field;
  const format = field.format ?? field.label;
  if (value === '') return isRequired ? { field: name, reason: 'missing' } : null;
  const doubt = check === 'iban' ? ibanDoubt(name, value) : null;
  if (doubt !== null) return doubt;
  const isOdd = check === 'iban' && ibanProblem(value) !== null;
  if (isOdd || (pattern !== null && !new RegExp(pattern).test(value.toUpperCase()))) {
    return { field: name, reason: 'malformed', format };
  }
  return passesCheck(check, value) ? null : { field: name, reason: 'wrongCheck', format };
}

/** An account for who may not read its number: the hidden fields show their last signs. */
export function shownAccount(
  pack: PaymentsPack,
  values: Readonly<Record<string, string>>,
): Readonly<Record<string, string>> {
  const hidden = pack.accountFields.filter(({ isHidden }) => isHidden).map(({ name }) => name);
  return Object.fromEntries(
    Object.entries(values).map(([name, value]) => [
      name,
      hidden.includes(name) ? hiddenNumber(value) : value,
    ]),
  );
}

/** A bank account as its market writes one: what is stored, and what is wrong with it. */
export function checkAccount(
  pack: PaymentsPack,
  typed: Readonly<Record<string, string>>,
): AccountCheck {
  const read = pack.accountFields.map((field) => {
    const value = plainOf(field, typed[field.name] ?? '');
    return { name: field.name, value, problem: problemOf(field, value) };
  });
  const unknown = Object.keys(typed)
    .filter((name) => !pack.accountFields.some((field) => field.name === name))
    .map((field): AccountProblem => ({ field, reason: 'unknownField' }));
  return {
    values: Object.fromEntries(
      read.filter(({ value }) => value !== '').map(({ name, value }) => [name, value]),
    ),
    problems: [...read.flatMap(({ problem }) => problem ?? []), ...unknown],
  };
}
