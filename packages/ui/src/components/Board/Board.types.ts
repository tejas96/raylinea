import type { TranslatedText } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import type { ReactNode } from 'react';
import type { Tone } from '../../primitives/Tone/tone.types';
import type { ListMore } from '../Button/Button.types';
import type { MenuItem } from '../Menu/Menu.types';

export interface BoardColumn<Card, Stage extends string = string> {
  readonly key: Stage;
  readonly label: TranslatedText;
  readonly tone: Tone;
  /** Every card of the column, also those not read yet. */
  readonly count: number;
  /** The column's sum, as money is written. */
  readonly sum?: string;
  /** Under its name: whose turn it is, and for how long as a rule. */
  readonly about?: TranslatedText;
  readonly cards: readonly Card[];
  /** Drawn while `cards` holds fewer than `count`. */
  readonly more?: ListMore;
}

/**
 * **Records by the stage they are in.** A card moves by a drag, or by its menu, which the keyboard and
 * a finger use too. The board never moves a card itself: it asks by `onMove`, and the card stands in
 * its new column once the caller's read says so.
 */
export interface BoardProps<Card, Stage extends string = string> {
  /** The board's spoken name. */
  readonly label: TranslatedText;
  readonly columns: Read<readonly BoardColumn<Card, Stage>[]>;
  readonly keyOf: (card: Card) => string;
  readonly nameOf: (card: Card) => string;
  readonly hrefOf: (card: Card) => string;
  /** What stands under the name. */
  readonly body: (card: Card) => ReactNode;
  /** Who handles it: a face at the end of the name's line. */
  readonly face?: (card: Card) => ReactNode;
  readonly onOpen: (card: Card) => void;
  /** The columns this card may go to, by the flow's own rule; its own column never. */
  readonly movesOf: (card: Card) => readonly Stage[];
  readonly onMove: (card: Card, column: Stage) => void;
  /** A card's other acts, under the moves. */
  readonly acts?: (card: Card) => MenuItem[];
  /** Few columns, all to be seen at once: they share the board's width, and no row of names stands over it. */
  readonly fits?: boolean;
  /** In place of the board when no column has a card: an `EmptyState`. */
  readonly empty: ReactNode;
}
