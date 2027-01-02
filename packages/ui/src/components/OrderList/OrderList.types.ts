import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';

/**
 * **Things in an order that a person gives them**: the stages of a board, the fields of a form. A row is
 * taken by its handle, with the mouse, a finger or the arrow keys.
 */
export interface OrderListProps<Item> {
  readonly label: TranslatedText;
  readonly items: readonly Item[];
  readonly keyOf: (item: Item) => string;
  readonly nameOf: (item: Item) => string;
  /** They stand as they are: a row has no handle. */
  readonly isFixed?: boolean;
  readonly children: (item: Item) => ReactNode;
  /** All keys in their new order, once a row stands at another place. */
  readonly onOrder: (keys: readonly string[]) => void;
}
