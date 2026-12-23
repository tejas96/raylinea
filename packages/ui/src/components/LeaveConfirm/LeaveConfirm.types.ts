import type { TranslatedText } from '@raylinea/contracts';
/**
 * LeaveConfirm — *Leave without saving?*: the ask a
 * settings page raises when the person moves away holding an unsaved change. The move waits on an
 * answer — no close and no dismissal, or a stray click outside would leave the change neither kept
 * nor dropped; Android's Back answers *Keep*, the way back it always is. Every word comes from the
 * page that asks, already in the reader's language (`D2`).
 */
export interface LeaveConfirmProps {
  open: boolean;
  /** The question, from `packages/i18n`. */
  title: TranslatedText;
  /** What is lost by leaving, from `packages/i18n`. */
  body: TranslatedText;
  /** The destructive answer that drops the change and leaves. */
  discard: TranslatedText;
  /** The answer that stays on the page with the change held. */
  keep: TranslatedText;
  onKeep: () => void;
  onLeave: () => void;
}
