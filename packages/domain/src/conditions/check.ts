import { type Condition, type ConditionLine, conditionLines, type FactKind } from './condition';
import type { FactKindOf } from './evaluate';
import { isConditionOp, type OperandKind, operatorOf } from './ops';

export interface ConditionProblem {
  /** Where the line stands: `all.0`. */
  readonly path: string;
  readonly reason: 'unknownFact' | 'unknownOp' | 'wrongValue';
}

const DAY = /^\d{4}-\d{2}-\d{2}/;

function isOneOf(kind: FactKind, value: unknown): boolean {
  if (kind === 'yesNo') return typeof value === 'boolean';
  if (kind === 'date') return typeof value === 'string' && DAY.test(value);
  if (kind === 'text' || kind === 'oneOf' || kind === 'manyOf') {
    return typeof value === 'string' && value !== '';
  }
  return value !== '' && typeof value !== 'boolean' && Number.isFinite(Number(value));
}

const FITS: Readonly<Record<OperandKind, (kind: FactKind, value: unknown) => boolean>> = {
  nothing: (_kind, value) => value === undefined,
  one: isOneOf,
  two: (kind, value) =>
    Array.isArray(value) && value.length === 2 && value.every((each) => isOneOf(kind, each)),
  list: (kind, value) =>
    Array.isArray(value) && value.length > 0 && value.every((each) => isOneOf(kind, each)),
  days: (_kind, value) => typeof value === 'number' && Number.isInteger(value) && value >= 0,
};

function reasonOf(line: ConditionLine, kindOf: FactKindOf): ConditionProblem['reason'] | null {
  const kind = kindOf(line.fact);
  if (kind === null) return 'unknownFact';
  if (!isConditionOp(line.op)) return 'unknownOp';
  const { kinds, operand } = operatorOf(line.op);
  return kinds.includes(kind) && FITS[operand](kind, line.value) ? null : 'wrongValue';
}

/** What is wrong with a condition before it is saved. One that was saved is evaluated as it is. */
export function conditionProblems(
  condition: Condition,
  kindOf: FactKindOf,
): readonly ConditionProblem[] {
  return conditionLines(condition).flatMap(({ line, path }) => {
    const reason = reasonOf(line, kindOf);
    return reason === null ? [] : [{ path, reason }];
  });
}
