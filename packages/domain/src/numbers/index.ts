/** The numbers of papers: how they look, when they start again, and what a market allows. */
export {
  areNumbersAlike,
  NUMBER_DIGITS_MAX,
  NUMBER_PATTERN_MAX,
  NUMBER_SIGNS,
  type NumberFormatProblem,
  type NumberLook,
  type NumberSign,
  numberFormatProblem,
  numberLookOf,
  numberPatternOf,
  numberPeriod,
  paperNumber,
  RUNNING_NUMBER_MAX,
} from './format';
export {
  ALL_NUMBER_KINDS,
  isNumberKind,
  isTaxPaper,
  NUMBER_KINDS,
  NUMBER_RESTARTS,
  type NumberFormat,
  type NumberKind,
  type NumberRestart,
  startFormatOf,
} from './kinds';
export { LOG_PAGE_SIZES, LOG_SPANS, type LogSpan, logSpans } from './log-spans';
export { type MoneyYear, moneyYearOf } from './money-year';
