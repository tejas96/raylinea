import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import type { ValueSourceLevel, ValueSourceSpec } from '../ValueSource';

/** Density mode — expressive is the brand's roomy default, functional the dense working set. */
export type TextareaDensity = 'expressive' | 'functional';

export interface TextareaProps {
  value?: string;
  onChange?: (value: string) => void;
  /** The box was left — a form that saves a field when it is left saves it here. */
  onLeave?: () => void;
  label?: TranslatedText;
  /** The label is said, not drawn: the form draws it beside the box itself (a count in its tag). */
  labelSpokenOnly?: boolean;
  placeholder?: TranslatedText;
  rows?: number;
  /** Shows a counter that warns before it blocks. */
  maxLength?: number;
  /**
   * **Which layer supplied this wording** — rendered in the declared field slot: under the field,
   * above `helper`/`error`, so it survives a validation message appearing. The
   * per-language sections are the case: *"Falling back to Hindi"* is which-layer-supplied-this, not
   * free prose in `helper`. Mutually exclusive with an override line, as in `Input`.
   *
   * A spec object, a bare level string or a ready node — all three go through `renderAttribution`,
   * which is what resolves the first two into `ValueSource`. The field's `label` is passed as the
   * spec's `fieldName`, so the override action names the field it belongs to.
   */
  attribution?: ValueSourceSpec | ValueSourceLevel | ReactNode;
  density?: TextareaDensity;
  disabled?: boolean;
  helper?: TranslatedText;
  error?: TranslatedText;
  name?: string;
}
