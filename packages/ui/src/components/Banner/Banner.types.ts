import type { TranslatedText } from '@raylinea/contracts';
import type { ReactNode } from 'react';
import type { FocusAfter } from '../../primitives/FocusAfter';

export type BannerKind =
  | 'state'
  | 'review-needed'
  | 'validation'
  | 'suggestion'
  /** A plain information line — "View only — Rajesh or Operations edit." The "i" glyph on the info
   *  tone, never dismissible: a fact about what is on screen is not tapped away. */
  | 'info';

export type BannerTone = 'danger' | 'warning' | 'info' | 'success' | 'accent' | 'neutral';

/** The glyph names the kind table picks from. Each is the kind's non-colour channel. */
export type BannerGlyph = 'alert' | 'info' | 'review' | 'spark';

/** One row of the kind table: tone, ARIA role and glyph. */
export interface BannerKindMeta {
  tone: BannerTone;
  role: string;
  icon: BannerGlyph;
}

/**
 * In-page statement of a fact about what's on screen: needs review, not saved, view
 * only. Never covers content, never blocks interaction, and disappears when the fact
 * stops being true rather than being dismissed into silence.
 */
interface BannerOwnProps {
  /** Picks the tone, glyph and ARIA role. */
  kind?: BannerKind;
  /** Bold first line. Omit for a single-line banner. */
  title?: TranslatedText;
  /** Body copy. Omit for a title-only banner. */
  children?: ReactNode;
  /** Trailing action — a `Button`. */
  action?: ReactNode;
  /**
   * Opt-in only. **Ignored for `validation`, `state` and `info`** (`NEVER_DISMISSIBLE`): none of them
   * stops being true because a person tapped the cross.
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
