/** The one language of conditions: tests on facts, and the answer that says which test was not met. */
export { type ConditionProblem, conditionProblems } from './check';
export {
  CONDITION_DEPTH_MAX,
  CONDITION_LINES_MAX,
  type Condition,
  type ConditionLine,
  type ConditionValue,
  conditionLines,
  FACT_KINDS,
  type FactKind,
  type FactValue,
} from './condition';
export {
  type ConditionAnswer,
  evaluateCondition,
  type FactKindOf,
  type FactValues,
  type LineAnswer,
  type UnclearReason,
  type Verdict,
} from './evaluate';
export {
  CONDITION_OPS,
  type ConditionOp,
  conditionOpsFor,
  isConditionOp,
  type Moment,
  type OperandKind,
  operandOf,
} from './ops';
export { TEXT_WAYS, type TextWay } from './text-ways';
