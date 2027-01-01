import { dayAt, type Zoned } from '../format/datetime';
import { dayAfter } from '../format/instant';
import type { ConditionValue, FactKind, FactValue } from './condition';

/** When and where a condition is asked: a day is the company's. */
export interface Moment extends Zoned {
  readonly now: number;
}

/** What an operator is compared with: nothing, one value, two, a list, or a count of days. */
export type OperandKind = 'nothing' | 'one' | 'two' | 'list' | 'days';

/** `null` when the value is not one this operator can read. */
type Test = (seen: FactValue, value: ConditionValue | undefined, moment: Moment) => boolean | null;

interface Operator {
  readonly kinds: readonly FactKind[];
  readonly operand: OperandKind;
  readonly test: Test;
  /** Its answer for a fact without a value. */
  readonly whenMissing: boolean;
}

const plain = (text: string) => text.normalize('NFKC').trim().toLowerCase();

/** An amount is text on the wire and a figure to compare. */
const figure = (value: unknown): number | null => {
  const read = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  return typeof read === 'number' && Number.isFinite(read) ? read : null;
};

const listed = (value: unknown): readonly string[] | null =>
  Array.isArray(value) ? value.map((each) => plain(String(each))) : null;

const day = (value: unknown, moment: Moment): string | null =>
  typeof value === 'string' ? dayAt(moment, value) || null : null;

/** Equal as its kind compares: an amount by its figure, text without case. A yes never equals the text `true`. */
function same(seen: FactValue, value: ConditionValue | undefined): boolean | null {
  if (value === undefined || typeof value === 'object') return null;
  if (typeof seen === 'boolean' || typeof value === 'boolean') {
    return typeof seen === typeof value ? seen === value : null;
  }
  const [left, right] = [figure(seen), figure(value)];
  if (left !== null && right !== null) return left === right;
  return plain(String(seen)) === plain(String(value));
}

const not = (answer: boolean | null) => (answer === null ? null : !answer);

const compared =
  (holds: (seen: number, value: number) => boolean): Test =>
  (seen, value) => {
    const [left, right] = [figure(seen), figure(value)];
    return left === null || right === null ? null : holds(left, right);
  };

const onDay =
  (holds: (seen: string, value: string) => boolean): Test =>
  (seen, value, moment) => {
    const [left, right] = [day(seen, moment), day(value, moment)];
    return left === null || right === null ? null : holds(left, right);
  };

/** Against a day some days from today. */
const fromToday =
  (holds: (seen: string, today: string, days: number) => boolean): Test =>
  (seen, value, moment) => {
    const [left, days] = [day(seen, moment), figure(value)];
    return left === null || days === null ? null : holds(left, dayAt(moment, moment.now), days);
  };

const textTest =
  (holds: (seen: string, value: string) => boolean): Test =>
  (seen, value) =>
    typeof value === 'string' ? holds(plain(String(seen)), plain(value)) : null;

const inList: Test = (seen, value) => listed(value)?.includes(plain(String(seen))) ?? null;

const overList =
  (holds: (seen: readonly string[], asked: readonly string[]) => boolean): Test =>
  (seen, value) => {
    const [held, asked] = [listed(seen), listed(value)];
    return held === null || asked === null ? null : holds(held, asked);
  };

const between: Test = (seen, value, moment) => {
  if (!Array.isArray(value) || value.length !== 2) return null;
  const [from, to] = value;
  const asDays = [seen, from, to].map((each) => (figure(each) === null ? day(each, moment) : null));
  const [at, first, last] = asDays;
  if (at && first && last) return first <= at && at <= last;
  const [held, least, most] = [figure(seen), figure(from), figure(to)];
  return held === null || least === null || most === null ? null : least <= held && held <= most;
};

const SINGLE = ['text', 'number', 'money', 'power', 'date', 'yesNo', 'oneOf'] as const;
const FIGURES = ['number', 'money', 'power'] as const;
const WORDS = ['text', 'oneOf'] as const;
const ALL = [...SINGLE, 'manyOf'] as const;

const line = (
  kinds: readonly FactKind[],
  operand: OperandKind,
  test: Test,
  whenMissing = false,
): Operator => ({ kinds, operand, test, whenMissing });

/** Every operator, by its permanent name. Its words are `condition.<name>`. */
const OPERATORS = {
  is: line(SINGLE, 'one', same),
  isNot: line(SINGLE, 'one', (seen, value) => not(same(seen, value)), true),
  contains: line(
    ['text'],
    'one',
    textTest((seen, value) => seen.includes(value)),
  ),
  startsWith: line(
    ['text'],
    'one',
    textTest((seen, value) => seen.startsWith(value)),
  ),
  anyOf: line(WORDS, 'list', inList),
  noneOf: line(WORDS, 'list', (seen, value, moment) => not(inList(seen, value, moment)), true),
  moreThan: line(
    FIGURES,
    'one',
    compared((seen, value) => seen > value),
  ),
  atLeast: line(
    FIGURES,
    'one',
    compared((seen, value) => seen >= value),
  ),
  lessThan: line(
    FIGURES,
    'one',
    compared((seen, value) => seen < value),
  ),
  atMost: line(
    FIGURES,
    'one',
    compared((seen, value) => seen <= value),
  ),
  between: line([...FIGURES, 'date'], 'two', between),
  before: line(
    ['date'],
    'one',
    onDay((seen, value) => seen < value),
  ),
  after: line(
    ['date'],
    'one',
    onDay((seen, value) => seen > value),
  ),
  olderThanDays: line(
    ['date'],
    'days',
    fromToday((seen, today, days) => seen < dayAfter(today, -days)),
  ),
  inLastDays: line(
    ['date'],
    'days',
    fromToday((seen, today, days) => dayAfter(today, -days) <= seen && seen <= today),
  ),
  inNextDays: line(
    ['date'],
    'days',
    fromToday((seen, today, days) => today <= seen && seen <= dayAfter(today, days)),
  ),
  hasAny: line(
    ['manyOf'],
    'list',
    overList((seen, asked) => asked.some((one) => seen.includes(one))),
  ),
  hasAll: line(
    ['manyOf'],
    'list',
    overList((seen, asked) => asked.every((one) => seen.includes(one))),
  ),
  hasNone: line(
    ['manyOf'],
    'list',
    overList((seen, asked) => !asked.some((one) => seen.includes(one))),
    true,
  ),
  isThere: line(ALL, 'nothing', () => true),
  isMissing: line(ALL, 'nothing', () => false, true),
} as const satisfies Readonly<Record<string, Operator>>;

export type ConditionOp = keyof typeof OPERATORS;
export const CONDITION_OPS = Object.keys(OPERATORS) as readonly ConditionOp[];

/** A stored condition can name an operator of a newer release. */
export function isConditionOp(name: string): name is ConditionOp {
  return Object.hasOwn(OPERATORS, name);
}

export function operatorOf(op: ConditionOp): Operator {
  return OPERATORS[op];
}

/** The operators a fact of this kind can be asked with, in the order a form offers them. */
export function conditionOpsFor(kind: FactKind): readonly ConditionOp[] {
  return CONDITION_OPS.filter((op) => operatorOf(op).kinds.includes(kind));
}

export function operandOf(op: ConditionOp): OperandKind {
  return operatorOf(op).operand;
}
