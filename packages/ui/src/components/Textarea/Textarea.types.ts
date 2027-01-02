import type { TranslatedText } from '@raylinea/contracts';

export interface TextareaProps {
  value?: string;
  onChange?: (value: string) => void;
  /** The box was left — a form that saves a field when it is left saves it here. */
  onLeave?: () => void;
  label?: TranslatedText;
  /** The label is said, not drawn: the form draws it beside the box itself (a count in its tag). */
  labelSpokenOnly?: boolean;
  placeholder?: TranslatedText;
  /** How tall it stands before it grows. Default 4. */
  rows?: number;
  /** Shows a counter that warns before it blocks. */
  maxLength?: number;
  disabled?: boolean;
  helper?: TranslatedText;
  error?: TranslatedText;
  name?: string;
  /** Each new number puts the keyboard here: the first wrong field of a form asks with one. */
  focusRequest?: number;
}
