/** What the product knows of a record, by permanent names that rules, prices and templates share. */
export {
  type FactBook,
  type FactSourceRef,
  factsFor,
  factValues,
  type KnownFact,
  mayKnowFact,
} from './book';
export {
  FACT_CATALOGUE,
  FACT_NAMES,
  type FactName,
  factAreaOf,
  factKindOf,
  factLineOf,
  isFactName,
} from './catalogue';
export type { FactLine, FactList } from './line';
