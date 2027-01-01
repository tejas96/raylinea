import { isDeepStrictEqual } from 'node:util';

/**
 * The columns a new card changes. Each `group` is one fact of a card as the columns that hold it, and
 * is taken whole, and only where it differs from the card before: a value that a person changed in the
 * studio survives a card that repeats the old one. `before` is `null` for the first card.
 */
export function changedColumns<Card, Columns extends object>(
  groups: readonly ((card: Card) => Partial<Columns>)[],
  card: Card,
  before: Card | null,
): Partial<Columns> {
  const changed = groups.flatMap((group) => {
    const columns = group(card);
    return before !== null && isDeepStrictEqual(columns, group(before)) ? [] : [columns];
  });
  return Object.assign({}, ...changed);
}
