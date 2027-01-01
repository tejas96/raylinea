import type { Condition, ConditionLine, FactKind, FactValue } from './condition';
import { isConditionOp, type Moment, operatorOf } from './ops';

/** `cannotTell`: this release does not know the fact or the operator, or the fact was not given. */
export type Verdict = 'yes' | 'no' | 'cannotTell';

export type UnclearReason = 'unknownFact' | 'unknownOp' | 'notGiven' | 'wrongValue';

export interface LineAnswer {
  readonly line: ConditionLine;
  readonly verdict: Verdict;
  /** The value it was held against, `null` for none. */
  readonly seen: FactValue;
  /** Why it cannot be told; `null` when it can. */
  readonly reason: UnclearReason | null;
}

export interface ConditionAnswer {
  readonly verdict: Verdict;
  /** Every line with its own answer, so that a screen can say which one was not met. */
  readonly lines: readonly LineAnswer[];
}

/** What is known of one fact: its kind, and no more. */
export type FactKindOf = (fact: string) => FactKind | null;

export type FactValues = Readonly<Record<string, FactValue>>;

interface Asked {
  readonly values: FactValues;
  readonly kindOf: FactKindOf;
  readonly moment: Moment;
}

const isEmpty = (value: FactValue) =>
  value === null || value === '' || (Array.isArray(value) && value.length === 0);

const unclear = (line: ConditionLine, reason: UnclearReason, seen: FactValue): LineAnswer => ({
  line,
  verdict: 'cannotTell',
  seen,
  reason,
});

const told = (line: ConditionLine, holds: boolean, seen: FactValue): LineAnswer => ({
  line,
  verdict: holds ? 'yes' : 'no',
  seen,
  reason: null,
});

function answerLine(line: ConditionLine, { values, kindOf, moment }: Asked): LineAnswer {
  const seen = Object.hasOwn(values, line.fact) ? values[line.fact] : undefined;
  const kind = kindOf(line.fact);
  if (kind === null) return unclear(line, 'unknownFact', seen ?? null);
  if (!isConditionOp(line.op)) return unclear(line, 'unknownOp', seen ?? null);
  if (seen === undefined) return unclear(line, 'notGiven', null);
  const { kinds, test, whenMissing } = operatorOf(line.op);
  if (!kinds.includes(kind)) return unclear(line, 'wrongValue', seen);
  if (isEmpty(seen)) return told(line, whenMissing, null);
  const holds = test(seen, line.value, moment);
  return holds === null ? unclear(line, 'wrongValue', seen) : told(line, holds, seen);
}

/** One `no` decides `all`, one `yes` decides `any`; before that, what cannot be told stays so. */
function together(
  answers: readonly ConditionAnswer[],
  decides: 'yes' | 'no',
  otherwise: 'yes' | 'no',
): ConditionAnswer {
  const verdicts = answers.map(({ verdict }) => verdict);
  const lines = answers.flatMap((answer) => answer.lines);
  if (verdicts.length === 0) return { verdict: 'yes', lines };
  if (verdicts.includes(decides)) return { verdict: decides, lines };
  return { verdict: verdicts.includes('cannotTell') ? 'cannotTell' : otherwise, lines };
}

/** Whether a condition holds for these facts, with the answer of each line. It never throws. */
export function evaluateCondition(condition: Condition, asked: Asked): ConditionAnswer {
  if ('fact' in condition) {
    const answer = answerLine(condition, asked);
    return { verdict: answer.verdict, lines: [answer] };
  }
  const parts = 'all' in condition ? condition.all : condition.any;
  const answers = parts.map((part) => evaluateCondition(part, asked));
  return 'all' in condition ? together(answers, 'no', 'yes') : together(answers, 'yes', 'no');
}
