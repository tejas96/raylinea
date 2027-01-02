import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';

/** One thing that is known of a record, or not yet. */
export interface Fact {
  readonly key: string;
  readonly label: TranslatedText;
  /** `null`: nobody told it yet. */
  readonly value: ReactNode | null;
  /**
   * What stands in its place while it is changed. Without it the fact is only read. A field that is done
   * with one choice calls `done`, and the words are back.
   */
  readonly field?: (done: () => void) => ReactNode;
  /** Opens something of its own in place of a field: a panel with an address and a map. */
  readonly onPress?: () => void;
  /** What a missing one is asked with, where "Add" is not what it does. */
  readonly ask?: TranslatedText;
}

export interface FactListProps {
  /** What the facts are about. */
  readonly title: TranslatedText;
  /** Something small at the end of the title: a menu, a link. */
  readonly more?: ReactNode;
  readonly facts: readonly Fact[];
  /** The key of the one that is being changed; the page holds it, so only one is open. */
  readonly at: string | null;
  readonly onAt: (key: string | null) => void;
  /** Two beside each other where there is room: for a list that has the whole column. */
  readonly isWide?: boolean;
  /** Under the facts: why something typed is not saved. */
  readonly foot?: ReactNode;
}
