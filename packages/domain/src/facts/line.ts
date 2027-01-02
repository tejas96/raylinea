import type { FactKind } from '../conditions/condition';
import type { Right } from '../rights';

/** Lists that are not written here: a form asks for them. */
export type FactList =
  | 'markets'
  | 'regions'
  | 'languages'
  | 'roles'
  | 'members'
  | 'customerTypes'
  | 'sources'
  | 'stages'
  | 'financing';

/** One thing the product knows of a record. Its words are `fact.<name>`. */
export interface FactLine {
  readonly kind: FactKind;
  /** For `oneOf` and `manyOf`: the values, or the list they come from. */
  readonly options?: readonly string[] | FactList;
  /** What a number counts. Money stands in the company's currency and power in kW without it. */
  readonly unit?: 'days' | 'kWh' | 'percent';
  /** Who may see it, besides being able to see the record. An amount of money always needs `money.see`. */
  readonly needs?: Right;
}
