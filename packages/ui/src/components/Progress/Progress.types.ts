import type { TranslatedText } from '@raylinea/contracts';

/**
 * **How far a thing has come**: a file that goes up, a job's papers, a payment in parts. A wait that
 * only turns is a button's `loading`, and a read's is `ReadFrame`.
 */
export interface ProgressProps {
  /** What is on its way. */
  readonly label: TranslatedText;
  /** `null` while no one can say how far it is. */
  readonly value: number | null;
  /** What `value` is full at. */
  readonly max?: number;
  /** The figure beside the label: "45 %", "3 of 12 photos". */
  readonly write: (value: number) => string;
  readonly helper?: TranslatedText;
  /** It stopped: what is wrong and how to put it right. */
  readonly error?: TranslatedText;
}
