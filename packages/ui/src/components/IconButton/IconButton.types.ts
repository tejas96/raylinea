import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import type { ActionReasonSentence } from '../ActionReason/ActionReason.types';

export type IconButtonVariant = 'surface' | 'dark' | 'ghost';

export interface IconButtonProps {
  children?: ReactNode;
  /** diameter in px; visual size (min touch target stays 44) */
  size?: number;
  /** required for a11y — icon-only buttons must carry a label */
  label: TranslatedText;
  variant?: IconButtonVariant;
  disabled?: boolean;
  /**
   * **Why it is off**, opened in the `Explainer` bubble above the circle on a tap, click, focus or
   * hover (`ReasonExplainer`); the control becomes `aria-disabled` and stays focusable, and nothing
   * is drawn under it. Only with `disabled`. Where the act is someone else's, the surface owes a
   * `ScopeNote` instead.
   */
  disabledReason?: ActionReasonSentence;
  /** Holds the reason bubble open (`true`) or shut (`false`); unset lets a tap open it. */
  reasonOpen?: boolean;
  /**
   * A toggle's state — a star, a hide: set, the circle is a pressed toggle a screen reader hears as
   * on or off (`aria-pressed`); unset, a plain act.
   */
  pressed?: boolean;
  /**
   * This circle's act is out — a row's *Done* saving. Stated as `true` or `false` while it can be
   * out, never dropped (`aria-busy`); unset, it never is.
   */
  busy?: boolean;
  onClick?: () => void;
  /**
   * A link the circle opens in place of `onClick` — a `tel:` number to call. It is drawn as a
   * link. Off (`disabled`), it opens nothing.
   */
  href?: string;
}
