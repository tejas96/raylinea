import type { TranslatedText } from '@raylinea/contracts';

/** A code a person was sent, typed or pasted: a box for each digit. */
export interface OtpInputProps {
  /** Default 6. */
  length?: number;
  value?: string;
  /** Told the digits alone, 0 to 9. */
  onChange?: (value: string) => void;
  /** Enter, or a phone keyboard's done key: the step's primary, as its button is. */
  onSubmit?: () => void;
  label: TranslatedText;
  helper?: TranslatedText;
  error?: TranslatedText;
  disabled?: boolean;
  /**
   * Shows a code it will not take: not editable, on the normal ground, never greyed.
   * `disabled` is for a field with nothing to take.
   */
  readOnly?: boolean;
  /** A request is running with this code: read-only for its length, and announced as busy. */
  busy?: boolean;
  autoFocus?: boolean;
}
