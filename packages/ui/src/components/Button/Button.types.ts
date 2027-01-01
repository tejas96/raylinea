import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode, Ref } from 'react';
import type { FocusAfter, FocusHandle } from '../../primitives/FocusAfter';
import type { OpenerProps } from '../../shadcn/opener';

/** A label's figures, and the whole line as a screen reader hears it. */
export interface ButtonFigures {
  readonly values: readonly string[];
  readonly spoken: TranslatedText;
}

/** `primary` is the screen's main act, in the main colour; `secondary` any other act beside it. */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive';

/**
 * `prominent` is a screen's one main verb: the largest button,
 * read before anything else on the page. At most one per screen, and only on `primary`.
 */
export type ButtonSize = 'prominent' | 'lg' | 'md' | 'sm';

/** `danger`: the danger words, for a row's act that ends something. */
export type ButtonTone = 'danger';

export interface ButtonProps {
  /**
   * The words on the button — required: a Button with only an `icon` would be an icon-only control
   * with no accessible name, which the rule makes a build failure. An icon-only control is an
   * `IconButton`, whose `label` is required.
   */
  children: TranslatedText;
  /**
   * The figures the words hold as `FIGURE_SLOT`s — an amount in *Pay ₹3,999.00 now* — each drawn
   * with its digits in step where the translation placed it. The drawn runs are hidden from a screen
   * reader, so the line it hears, figures in place, comes with them.
   */
  figures?: ButtonFigures;
  /** Default `primary`. */
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  /**
   * **Why it is off**, in a tip over the button on a hover, on the keyboard's focus or on a tap
   * (`Tip`); nothing is drawn under it. Read only while `disabled`: an act that is there has no
   * reason. The button is then `aria-disabled` and stays focusable. Where the act is *absent* rather
   * than off, render no button and let the surface say why.
   */
  disabledReason?: TranslatedText;
  /**
   * Its act is out: a spinner comes over the words, which keep their room and their voice, and the
   * button is `aria-busy`. A press then sends nothing: the first is still out. Give `true` or `false`
   * where the act can be out, so the change moves.
   */
  loading?: boolean;
  /**
   * Leading icon node — a glyph this package draws: 20px, and a row act's glyph 16px
   * (`ShellGlyph` size `sm`).
   */
  icon?: ReactNode;
  iconRight?: ReactNode;
  fullWidth?: boolean;
  /** It sends the form that holds it, so Enter in a field does too. The form hears it, not `onClick`. */
  submits?: boolean;
  /** The id of that form, where the button stands outside of it: at the foot of a panel. */
  form?: string;
  /**
   * `danger` on a `secondary` or `ghost` button: the danger words and glyph on the white button, for a
   * row's act that ends something (Deactivate). Not read on `primary` or `destructive`; the confirm
   * itself stays `destructive`.
   */
  tone?: ButtonTone;
  /**
   * Set only on a button that shows and hides something below it: whether that is shown now. A
   * screen reader says "expanded" or "collapsed" with the words, so the state is never sight-only.
   */
  expanded?: boolean;
  /**
   * What a screen reader says in place of the words, when the words alone hide a rule the person
   * must hear ("Save. The price on the page changes at once.").
   * It starts with the visible words, so speech control can still find the button by what it shows.
   * Sets `aria-label`.
   */
  spokenName?: TranslatedText;
  /** A focus handle: focuses the `<button>`. */
  ref?: Ref<FocusHandle>;
  onClick?: () => void;
  /**
   * What the layer it opens adds to it (`Menu`'s `trigger` hands it over). Off or at work, the button
   * opens nothing.
   */
  opener?: OpenerProps;
}

/**
 * The one *Try again* every component's failed state draws. It leaves with the failed state it sits
 * in, so it names where focus lands then — the part that reloads, which stays.
 */
export interface RetryButtonProps {
  onRetry: () => void;
  focusAfter: FocusAfter;
  /** Default `md`; a whole panel's failure draws it at `lg`, a quiet card's at `sm`. */
  size?: ButtonSize;
}

/** The next part of a list, as its read stands. */
export interface ListMore {
  readonly onMore: () => void;
  readonly loading: boolean;
  /** The last try did not come; the button then tries again. */
  readonly failed: boolean;
}
