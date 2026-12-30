import type { HouseFact } from './roof-certificate';

/**
 * What the design basis report says: each value that a design was worked out from, and where that value is from. It
 * never says that a value is enough: the engineer does.
 */

export interface BasisFact extends HouseFact {
  /** Who says it; `null`: there is no value yet, or nobody knows it, or the line is a source itself. */
  readonly from: string | null;
}

export interface BasisFacts {
  readonly title: string;
  readonly facts: readonly BasisFact[];
}

export interface BasisSaid {
  readonly groups: readonly BasisFacts[];
  readonly notes: readonly string[];
}
