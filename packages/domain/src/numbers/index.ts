/** The numbers of papers: how they look, when they start again, and what a market allows. */
export {
  NUMBER_DIGITS_MAX,
  NUMBER_PATTERN_MAX,
  type NumberFormatProblem,
  numberFormatProblem,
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
export { type MoneyYear, moneyYearOf } from './money-year';
