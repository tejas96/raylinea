import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import type { OpenerProps } from '../../shadcn/opener';

export type IconButtonVariant = 'surface' | 'dark' | 'ghost';

export interface IconButtonProps {
  children?: ReactNode;
  /** The side in px. Under `touch-min` it grows to that. */
  size?: number;
  /** required for a11y — icon-only buttons must carry a label */
  label: TranslatedText;
  variant?: IconButtonVariant;
  disabled?: boolean;
  /** **Why it is off**, in a tip over the button, in place of its name. */
  disabledReason?: TranslatedText;
  /**
   * A toggle's state — a star, a hide: set, the button is a pressed toggle a screen reader hears as
   * on or off (`aria-pressed`); unset, a plain act.
   */
  pressed?: boolean;
  /**
   * This button's act is out — a row's *Done* saving. Stated as `true` or `false` while it can be
   * out, never dropped (`aria-busy`); unset, it never is. A press then sends nothing.
   */
  busy?: boolean;
  onClick?: () => void;
  /**
   * What the layer it opens adds to it, on the same terms as `Button`'s.
   */
  opener?: OpenerProps;
}
