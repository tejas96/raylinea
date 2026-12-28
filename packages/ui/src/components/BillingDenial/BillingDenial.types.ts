import type { TranslatedText } from '@raylinea/contracts';

/** One refused save: the state that refused it, what it was, what is paused and what still works. */
export interface BillingDenialView {
  readonly overline: TranslatedText | null;
  readonly title: TranslatedText;
  readonly lists: { readonly paused: TranslatedText; readonly stillWorks: TranslatedText } | null;
}

export interface BillingDenialWords {
  readonly paused: TranslatedText;
  readonly stillWorks: TranslatedText;
  /** The lists' name for a screen reader. */
  readonly lists: TranslatedText;
  readonly closeLabel: TranslatedText;
}

/**
 * The denial: a sheet on a phone and a centred modal on a wide page. The blocked control is never
 * disabled beforehand. It holds no act until a billing page exists to lead to.
 */
export interface BillingDenialProps {
  /** The refusal being shown; `null` keeps the denial closed. */
  denial: BillingDenialView | null;
  words: BillingDenialWords;
  /** Closing returns focus to the control that was refused (the overlay's own return). */
  onClose: () => void;
}
