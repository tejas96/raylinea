import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';

export interface PasswordFieldProps {
  readonly label: TranslatedText;
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** Whether the person types one they have or chooses a new one: a password manager then helps rightly. */
  readonly isNew?: boolean;
  /** What a form and a password manager call it. */
  readonly name?: string;
  readonly maxLength?: number;
  /** What is wrong, under the box, which it rings. It stands in place of the helper. */
  readonly error?: TranslatedText;
  readonly helper?: TranslatedText;
  /** A link at the end of the label's line: what to do without the password. */
  readonly labelEnd?: ReactNode;
  readonly disabled?: boolean;
  /** Each new number moves the focus into the field. */
  readonly focusRequest?: number;
}
