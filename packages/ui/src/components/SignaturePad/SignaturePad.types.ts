import type { TranslatedText } from '@raylinea/contracts';

/** One line of ink: its points, across and down, in `SIGNATURE_BOX`. */
export type SignatureStroke = readonly (readonly [across: number, down: number])[];

/** What was signed. It holds no colour and no size, so a paper prints it in its own ink. */
export type Signature =
  | { readonly kind: 'drawn'; readonly strokes: readonly SignatureStroke[] }
  | { readonly kind: 'typed'; readonly name: string };

/**
 * **A place to sign**, by a finger, a pen or a mouse, or by typing the name for a person who cannot
 * draw. Who signed, and when, is the caller's to keep.
 */
export interface SignaturePadProps {
  readonly label: TranslatedText;
  /** `null` while nothing is signed. The next person to sign gets a pad of their own: a new `key`. */
  readonly value: Signature | null;
  /** After each line that is drawn, and each letter that is typed. */
  readonly onChange: (value: Signature | null) => void;
  readonly disabled?: boolean;
  readonly helper?: TranslatedText;
  readonly error?: TranslatedText;
}
