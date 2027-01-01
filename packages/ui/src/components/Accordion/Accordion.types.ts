import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';

export interface AccordionRow {
  readonly key: string;
  readonly title: TranslatedText;
  /** What a person can know without opening it: "4 papers", a sum. */
  readonly fact?: string;
  readonly body: ReactNode;
}

/**
 * **Rows that open in place**, for what most people pass by: questions, older papers, the small
 * print. What everyone needs stands on the page, open.
 */
export interface AccordionProps {
  readonly rows: readonly AccordionRow[];
  /** The rows that stand open at first. */
  readonly startOpen?: readonly string[];
  /** One row at a time: opening one shuts the other. */
  readonly single?: boolean;
  /** The titles' place under the page's headings. */
  readonly level?: 2 | 3 | 4;
}
