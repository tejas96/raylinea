import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';

export interface TabItem<Key extends string = string> {
  readonly key: Key;
  readonly label: TranslatedText;
  /** How many things are in it. */
  readonly count?: number;
  /** Its own address, where it has one: it then opens in a new tab of the browser as any link does. */
  readonly href?: string;
}

/**
 * **The parts of one thing, one in view at a time**: a project's papers, its money, its people. A
 * choice between two looks of the same list is a `SegmentedControl`.
 */
export interface TabsProps<Key extends string = string> {
  /** What the tabs are of, said and not drawn. */
  readonly label: TranslatedText;
  readonly items: readonly TabItem<Key>[];
  readonly value: Key;
  readonly onChange: (key: Key) => void;
  /** What a tab shows. Only the one in view is there. */
  readonly children: (key: Key) => ReactNode;
}
