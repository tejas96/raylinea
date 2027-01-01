import type { TranslatedText } from '@raylinea/contracts';

/**
 * The ask before something is lost: *Leave without saving?*, *Discard this panel?*. It waits for an
 * answer, so a press outside does nothing; Escape is the answer that loses nothing.
 */
export interface ConfirmDialogProps {
  open: boolean;
  /** The question. */
  title: TranslatedText;
  /** Said first, in the medium weight: what is true now. */
  lead?: TranslatedText;
  /** What is lost. */
  body: TranslatedText;
  /** The act that loses it. */
  confirm: TranslatedText;
  /** The answer that keeps it, which holds the focus as the ask opens. */
  cancel: TranslatedText;
  onConfirm: () => void;
  onCancel: () => void;
}
