import type { TranslatedText } from '@raylinea/contracts';
import type { Read } from '@raylinea/domain';
import type { ReactNode } from 'react';
import type { ReadFrameWords } from '../ReadFrame/ReadFrame.types';

export interface RankedRow {
  readonly key: string;
  /** What is counted: a source, a person, a stage. */
  readonly name: string;
  /** Never below zero. */
  readonly value: number;
}

/**
 * **Things of one kind beside each other, by how much**: leads by source, sales by person. The rows
 * stand in the caller's order: the largest first, or the order they have of their own, as stages do.
 * All bars are one ink, since a bar's length says it all.
 */
export interface RankedBarsProps {
  readonly label: TranslatedText;
  readonly rows: Read<readonly RankedRow[]>;
  readonly write: (value: number) => string;
  /** Where a row leads: the records that make its figure. */
  readonly open?: {
    readonly hrefOf: (key: string) => string;
    readonly onOpen: (key: string) => void;
  };
  readonly empty: ReactNode;
  readonly words: ReadFrameWords;
}
