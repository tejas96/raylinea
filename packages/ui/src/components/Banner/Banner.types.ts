import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import type { FocusAfter } from '../../primitives/FocusAfter';

export type BannerKind =
  | 'state'
  | 'review-needed'
  | 'validation'
  | 'suggestion'
  | 'dunning'
  | 'data-integrity'
  | 'orphan-override'
  | 'below-cost'
  | 'preliminary'
  /** @deprecated Use `Disclosure`. A mandatory honesty line is document content in the reading flow, not a dismissible operator strip. */
  | 'disclaimer'
  | 'cap'
  | 'bundle'
  /** A plain information line — "View only — Rajesh or Operations edit." The "i" glyph on the info
   *  tone, never dismissible: a fact about what is on screen is not tapped away. */
  | 'info';

export type BannerTone = 'danger' | 'warning' | 'info' | 'success' | 'accent' | 'neutral';

/** The glyph names the kind table picks from. Each is the kind's non-colour channel. */
export type BannerGlyph = 'alert' | 'info' | 'rupee' | 'review' | 'spark';

/** One row of the kind table: tone, precedence rank, ARIA role and glyph. */
export interface BannerKindMeta {
  tone: BannerTone;
  rank: number;
  role: string;
  icon: BannerGlyph;
}

/**
 * In-page statement of a fact about what's on screen: needs review, overdue, below cost,
 * preliminary. Never covers content, never blocks interaction, and disappears when the fact
 * stops being true rather than being dismissed into silence.
 *
 * **Not the home of a mandatory disclosure.** `kind="disclaimer"` is superseded by `Disclosure`:
 * the verbatim line belongs *in the reading flow at the weight of the figures it qualifies*,
 * on the customer's own surface, where the rule bans operator alerts. It still renders and is never
 * dismissible, and it warns in the console.
 */
interface BannerOwnProps {
  /** Picks the tone, glyph, ARIA role and precedence rank. */
  kind?: BannerKind;
  /** Bold first line. Omit for a single-line banner. */
  title?: TranslatedText;
  /** Body copy. Omit for a title-only banner. */
  children?: ReactNode;
  /** Trailing action — use `BannerAction`. */
  action?: ReactNode;
  /**
   * Opt-in only. **Ignored for eight kinds** — `validation`, `data-integrity`, `below-cost`, the
   * billing/lifecycle three, `state`, `dunning` and `cap`, `info`, and the superseded `disclaimer`.
   * None of them stops being true because a user tapped the cross, and the billing banner is the
   * **guaranteed way back** — a dismissible way back is not one.
   */
  dismissible?: boolean;
  /** Override the kind's tone. Rarely right. */
  tone?: BannerTone;
  /** block = full-width strip (default) · pill = compact inline chip. */
  variant?: 'block' | 'pill';
  density?: 'expressive' | 'functional';
  icon?: ReactNode;
  /**
   * Below this much of the banner's **own** width (never the viewport), the action drops to its own
   * line under the body — its press target kept — so the copy keeps the whole width. Default 400: a
   * phone-width banner (343 inside 375) falls below it, a 600px strip does not. A pill ignores it.
   */
  actionBelow?: number;
  /** Fires when that own-width answer changes, so a surface arranging content around the banner
   *  reads this measurement instead of observing the same element a second time. */
  onFormChange?: (info: BannerForm) => void;
}

/** A banner with no way to dismiss it. */
interface BannerUndismissed {
  onDismiss?: undefined;
  dismissLabel?: undefined;
  focusAfter?: undefined;
}

/** A banner the person may dismiss, when its kind allows it and `dismissible` asks. */
interface BannerDismissed {
  onDismiss: () => void;
  /** The cross's accessible name — it carries no words, so this is all a screen reader hears. */
  dismissLabel: TranslatedText;
  /** Where focus lands once the banner has gone. */
  focusAfter: FocusAfter;
}

export type BannerProps = BannerOwnProps & (BannerUndismissed | BannerDismissed);

/** Where the banner put its action, and the own width that decided it. */
export interface BannerForm {
  actionStacked: boolean;
  width: number;
}
